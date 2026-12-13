"""Fetch only the two supported aggregate reports from first-party services.

See scripts/owned-reports.md. Nothing is fetched unless a source is configured.
"""
import argparse
import datetime as dt
import gzip
import io
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

MAX_BYTES = 3_200_000


class NoReportRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def get_report(url, token):
    request = urllib.request.Request(url, headers={'Authorization': 'Bearer ' + token})
    with urllib.request.build_opener(NoReportRedirect).open(request, timeout=50) as res:
        raw = res.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise ValueError('report too large')
    if raw[:2] == b'\x1f\x8b':
        with gzip.GzipFile(fileobj=io.BytesIO(raw)) as gz:
            raw = gz.read(MAX_BYTES + 1)
    if len(raw) > MAX_BYTES:
        raise ValueError('decoded report too large')
    return raw.decode('utf-16' if raw.startswith((b'\xff\xfe', b'\xfe\xff')) else 'utf-8-sig')


def apple_token():
    if os.getenv('ASC_ACCESS_TOKEN'):
        return os.environ['ASC_ACCESS_TOKEN']
    import jwt
    with open(os.environ['ASC_PRIVATE_KEY_FILE'], 'rb') as key:
        issued = int(time.time())
        return jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': issued, 'exp': issued + 900,
                           'aud': 'appstoreconnect-v1'}, key.read(), algorithm='ES256',
                          headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})


def play_token():
    if os.getenv('PLAY_ACCESS_TOKEN'):
        return os.environ['PLAY_ACCESS_TOKEN']
    import google.auth
    from google.auth.transport.requests import Request
    creds, _ = google.auth.default(scopes=['https://www.googleapis.com/auth/devstorage.read_only'])
    creds.refresh(Request())
    return creds.token


def apple_url(vendor, day):
    if not re.fullmatch(r'\d{1,18}', vendor):
        raise ValueError('invalid Apple vendor number')
    query = urllib.parse.urlencode({f'filter[{k}]': v for k, v in {
        'vendorNumber': vendor, 'reportType': 'SALES', 'reportSubType': 'SUMMARY', 'frequency': 'DAILY',
        'reportDate': day.isoformat(), 'version': '1_0'}.items()})
    return 'https://api.appstoreconnect.apple.com/v1/salesReports?' + query


def play_url(bucket, package, day):
    if not re.fullmatch(r'pubsite_prod_rev_[0-9]+', bucket):
        raise ValueError('invalid Play report bucket')
    if not re.fullmatch(r'[A-Za-z]\w*(?:\.[A-Za-z]\w*)+', package, re.ASCII):
        raise ValueError('invalid Android package')
    name = 'stats/installs/installs_%s_%s_country.csv' % (package, day.strftime('%Y%m'))
    return ('https://storage.googleapis.com/storage/v1/b/' + bucket + '/o/' +
            urllib.parse.quote(name, safe='') + '?alt=media')


def checked_origin(origin):
    site = urllib.parse.urlsplit(origin)
    local = site.hostname in ('127.0.0.1', 'localhost', '::1')
    if (site.scheme != 'https' and not (local and site.scheme == 'http') or not site.hostname
            or site.username or site.password or site.query or site.fragment or site.path not in ('', '/')):
        raise ValueError('A Site origin is required')
    return origin.rstrip('/')


def run_configured(origin, access, day=None):
    from daily import request_json
    origin = checked_origin(origin)
    day = day or (dt.datetime.now(dt.timezone.utc).date() - dt.timedelta(days=1))
    vendor = os.getenv('ASC_VENDOR_NUMBER', '')
    bucket = os.getenv('PLAY_REPORT_BUCKET', '')
    packages = sorted(set(p.strip() for p in os.getenv('PLAY_PACKAGES', '').split(',') if p.strip()))
    results = []
    def collect(kind, period, fetch, vendor_number=''):
        result = {'reportType': kind, 'period': period}
        try:
            report = fetch()
            if len(report) > 1_150_000:
                raise ValueError('report exceeds import limit')
            receipt = request_json(origin + '/api/owned-import',
                                   {'reportType': kind, 'vendor': vendor_number, 'reportText': report}, access)
            result.update(status='ok', metrics=receipt['metrics'], sourceRows=receipt['sourceRows'])
        except urllib.error.HTTPError as exc:
            result.update(status='unavailable' if exc.code == 404 else 'error', http=exc.code)
        except (OSError, KeyError, ValueError, ImportError, RuntimeError) as exc:
            result.update(status='error', reason=type(exc).__name__)
        except Exception as exc:
            # Auth libraries may include response bodies or identifying details in their messages.
            result.update(status='error', reason=type(exc).__name__)
        results.append(result)
    if vendor:
        # Retrying recent days catches delayed Sales reports without double-counting.
        for back in range(3):
            period = day - dt.timedelta(days=back)
            collect('apple_sales', period.isoformat(), lambda: get_report(apple_url(vendor, period), apple_token()), vendor)
    if bucket or packages:
        if not bucket or not packages:
            results.append({'reportType':'play_installs','status':'error','reason':'Both bucket and packages required'})
        else:
            months = [day]
            if day.day <= 7:
                months.append(day.replace(day=1) - dt.timedelta(days=1))
            for pkg in packages:
                for month in months:
                    collect('play_installs', month.strftime('%Y-%m'),
                            lambda: get_report(play_url(bucket, pkg, month), play_token()))
    return results


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Sync owned aggregate store reports')
    parser.add_argument('--origin', required=True)
    parser.add_argument('--day', type=dt.date.fromisoformat, help='Latest Apple day and Play month to request')
    args = parser.parse_args()
    access = os.environ.get('TAKI_SITE_ACCESS', '')
    origin = checked_origin(args.origin)
    if not access and urllib.parse.urlsplit(origin).hostname not in ('localhost', '127.0.0.1', '::1'):
        import getpass
        access = getpass.getpass('TAKI Site access: ')
    result = run_configured(origin, access, args.day)
    print(json.dumps(result, ensure_ascii=False))
    sys.exit(1 if any(r['status']=='error' for r in result) else 0)
