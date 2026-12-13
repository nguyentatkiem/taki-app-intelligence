"""Collector for the private TAKI Site. Supply the authorized service credential on stdin."""
import concurrent.futures
import getpass
import json
import sys
import subprocess
import urllib.error
import urllib.request
from urllib.parse import urlsplit


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def request_json(url, payload=None, access=None):
    headers = {'Accept': 'application/json'}
    body = None
    if payload is not None:
        headers['Content-Type'] = 'application/json'
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
    if access:
        headers['OAI-Sites-Authorization'] = 'Bearer ' + access
    request = urllib.request.Request(url, data=body, headers=headers)
    opener = urllib.request.build_opener(NoRedirect())
    with opener.open(request, timeout=68) as result:
        return json.load(result)


def verify_scanner(post, day):
    # Repeating a request for an unchanged input set is idempotent.
    error = None
    for _ in range(2):
        try:
            receipt = post('scanner-save', {'day': day})
            board = post('query', {'resource': 'scanner', 'edition': receipt['id'], 'day': day, 'receipt': True})
            if (not receipt.get('created') or receipt != board or board.get('day') != day
                    or len(set(board['top'])) != len(board['top']) or len(board['top']) != min(100,board['counts']['eligible'])):
                raise ValueError('Unexpected daily report')
            return {'day':day, 'id':board['id'], 'coverage':board['counts'], 'missing':board['missing'],
                    'top':len(board['top']), 'leaders':board['leaders']}
        except urllib.error.HTTPError as exc:
            if exc.code < 500:
                return {'error': 'Report HTTP '+str(exc.code)}
            error = 'HTTP '+str(exc.code)
        except (OSError, KeyError, ValueError, TypeError) as exc:
            error = type(exc).__name__
    return {'error': 'Scanner readback failed ('+str(error)+')'}


def verify_money(post, day, receipts):
    try:
        board = post('query', {'resource': 'money', 'country': 'VN', 'day': day})
        charts = {c['id']: c for c in board['charts']}
        expected = [r for r in receipts if r.get('ok') and r.get('country') == 'VN'
                    and r['collection'] in ('top_paid', 'top_grossing') and r['category'] in ('all', 'games')]
        if (board['day'] != day or board['country'] != 'VN'
                or any(charts[r['id']]['used'] != min(100, r['count']) for r in expected)
                or len(set(board['top'])) != min(100, board['counts']['eligible'])
                or len(board['records']) != board['counts']['apps']):
            raise ValueError('Money Radar readback mismatch')
        return {'day': day, 'charts': len(charts), 'positions': board['counts']['positions'],
                'shortlist': len(board['top']), 'monthDays': len(board['monthDays']),
                'portfolio': [board['catalog'][k]['name'] for k in board['portfolio']]}
    except (OSError, ValueError, TypeError, KeyError):
        return {'error': 'Could not verify the VN Money Radar'}


def run(origin, access):
    site = urlsplit(origin)
    if site.scheme != 'https' or not site.hostname or site.username or site.password or site.path not in ('', '/'):
        raise ValueError('Expected the verified https origin of the private Site')
    def post(path, args):
        return request_json(origin.rstrip('/')+'/api/'+path, args, access)

    def collect(group):
        try:
            result=post('batch', {'items':group})
            return result['outcomes']
        except (OSError,KeyError,ValueError):
            return [{**scope, 'ok':False, 'message':'Batch request incomplete'} for scope in group]

    def refresh_one(row):
        scope = {field:row[field] for field in ('store','country','collection','category')}
        try:
            denied = ('HTTP 401', 'HTTP 403', 'HTTP 429')
            if any(code in row.get('message','') for code in denied):
                return row
            retried = collect([scope])[0]
            if retried.get('ok') or row['store'] != 'ios' or any(code in retried.get('message','') for code in denied):
                return retried
            if row['store']=='ios':
                query=post('query',dict(resource='market',**scope))
                url=query['feedUrl']
                parsed=urlsplit(url)
                if parsed.scheme!='https' or parsed.hostname not in ('itunes.apple.com','rss.marketingtools.apple.com'):
                    raise ValueError('Unexpected RSS provider')
                rss=request_json(url)
                saved=post('import-feed',dict(feed=rss['feed'],**scope))
                return {**scope,**saved,'ok':saved.get('matched',False)}
        except (OSError,ValueError,KeyError) as problem:
            return {**scope,'ok':False,'message':type(problem).__name__}

    plan=post('coverage-health-record', {})
    todo=plan['items']
    groups=[todo[i:i+4] for i in range(0,len(todo),4)]
    results=[]
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        for batch in pool.map(collect,groups):
            results.extend(batch)
        failed=[i for i,r in enumerate(results) if not r.get('ok')]
        for idx,retry in zip(failed,pool.map(refresh_one,[results[i] for i in failed])):
            results[idx]=retry
    for r in results:
        if r.get('day')!=plan['day'] or ('readback' in r and r['readback']!=r['id']):
            r['ok']=False
            r.setdefault('message','Check date or stored revision')
    from coverage_health_daily import recover_missing_charts
    try:
        recovery = recover_missing_charts(post, plan['day'])
        keys = ('store','country','collection','category')
        outcomes = {tuple(r[k] for k in keys):r for r in results}
        for attempt in recovery['attempted']:
            row = outcomes.get(tuple(attempt[k] for k in keys))
            if row is None or row.get('ok') or attempt['status'] != 'observed':
                continue
            verified = post('query', dict(resource='market',day=plan['day'],
                            **{k:row[k] for k in keys}))
            if verified['chart'] and verified['chart']['id'] == attempt['id']:
                row.update(ok=True, id=attempt['id'], day=plan['day'], count=len(verified['rows']), readback=attempt['id'])
                row.pop('message',None)
    except (OSError,ValueError,KeyError,TypeError) as exc:
        recovery = {'error':type(exc).__name__}
    digests=[]
    for row in results:
        if not row.get('ok') or (row['country'],row['category'],row['collection']) != ('VN','all','top_free'):
            continue
        query={'store':row['store'],'country':'VN'}
        try:
            current=post('query',dict(resource='market',**query))
            if current['chart']['id']!=row['id'] or len(current['rows'])!=row['count']:
                row.update(ok=False,message='Stored rows differ from collection receipt')
                continue
            post('report',dict(mode='rules',**query))
            summary=post('hunter-digest',dict(day=plan['day'],**query))
            if summary['day']!=plan['day'] or summary['store']!=row['store'] or not summary['digestId']:
                raise ValueError('Digest scope mismatch')
            digests.append(dict(store=row['store'],id=summary['digestId'],countries=summary['countries'],
                                comparable=summary['comparable'],eligible=summary['eligible'],
                                shortlist=[a['id'] for a in summary['shortlist']]))
        except (OSError,KeyError,ValueError):
            row.update(ok=False,message='Report or verification step failed')
    ideas=None
    home=[r for r in results if r['country']=='VN' and r['category'] in ['all','games'] and r['collection']=='top_free']
    if any(r.get('ok') for r in home):
        try:
            edition=post('daily-ideas',dict(day=plan['day'],country='VN'))
            saved=post('query',dict(resource='niches',country='VN',day=plan['day'],briefId=edition['id']))
            if (edition['id']!=saved['id'] or saved['day']!=plan['day'] or saved['country']!='VN'
                or saved['picks']!=edition['picks'] or len(set(saved['picks']))!=len(saved['picks']) or len(saved['picks'])>10):
                raise ValueError('Invalid opportunity report')
            ideas=dict(id=saved['id'],day=saved['day'],positions=saved['positions'],topics=len(saved['items']),
                       titles=[next(i['name'] for i in saved['items'] if i['key']==k) for k in saved['picks']])
        except (OSError,ValueError,KeyError,StopIteration):
            ideas={'error':'Could not verify the VN daily brief'}
    competitors={'captured':0,'errors':[]}
    try:
        tracking=post('query',{'resource':'rival-plan'})
        if tracking['day']!=plan['day']:
            raise ValueError('Day rollover')
        for item in tracking['items']:
            try:
                request=dict(day=tracking['day'],**item)
                try:
                    receipt=post('rival-capture',request)
                except urllib.error.HTTPError as failure:
                    # When the listing parser cannot read the public page, try the same shared extractor locally.
                    # Respect explicit access refusals and rate limits, without retrying them.
                    error=failure.read(1024).decode('utf8',errors='replace')
                    if failure.code!=502 or 'HTTP 429' in error or 'HTTP 403' in error:
                        raise
                    try:
                        from public_profile import collect as public_listing
                        profile=public_listing(item['store'],item['country'],item['appId'])
                        receipt=post('rival-capture',dict(file=profile,**request))
                    except (ImportError,RuntimeError,TimeoutError,subprocess.SubprocessError) as source_error:
                        raise ValueError('Public listing unavailable') from source_error
                check=post('query',dict(resource='rival',day=tracking['day'],**item))
                if check['evidence']['id']!=receipt['id'] or check['evidence']['day']!=tracking['day']:
                    raise ValueError('Snapshot mismatch')
                competitors['captured']+=1
            except (OSError,ValueError,KeyError,TypeError) as exc:
                competitors['errors'].append(dict(**item,reason=str(type(exc).__name__)))
    except (OSError,ValueError,KeyError,TypeError):
        competitors['errors'].append({'reason':'Could not verify listing follow-up plan'})
    scanner=verify_scanner(post,plan['day'])
    money=verify_money(post,plan['day'],results)
    from validation_daily import refresh_validation
    try:
        validation=refresh_validation(post,plan['day'])
    except (OSError,KeyError,ValueError,TypeError):
        validation={'error':'Could not verify the validation board'}
    from aso_daily import refresh_aso
    from studio_daily import refresh_studios
    from visibility_daily import refresh_visibility
    from owned_reports import run_configured
    def check_upgrade(task):
        try:
            return task()
        except (OSError, ValueError, KeyError, TypeError, RuntimeError) as exc:
            return {'error': type(exc).__name__}
    def owned_summary():
        reports = run_configured(origin, access)
        return {'reports': reports, 'errors': [r for r in reports if r.get('status') == 'error']}
    upgrades = {
        'coverage': recovery,
        'aso': check_upgrade(lambda: refresh_aso(post, plan['day'])),
        'studios': check_upgrade(lambda: refresh_studios(post)),
        'visibility': check_upgrade(lambda: refresh_visibility(post, plan['day'])),
        'owned': check_upgrade(owned_summary)
    }
    upgrades_ok = all(not (entry.get('error') or entry.get('errors')) for entry in upgrades.values())
    result={'upgrades':upgrades,'validation':validation,'money':money,'scanner':scanner,'competitors':competitors,'ideas':ideas,'digests':digests,'total':len(todo),'successful':sum(1 for r in results if r.get('ok')),
            'positions':sum(r.get('count',0) for r in results if r.get('ok')),
            'incomplete':[r for r in results if not r.get('ok')]}
    print(json.dumps(result,ensure_ascii=False))
    return 0 if upgrades_ok and len(results)==len(todo) and not result['incomplete'] and not (ideas or {}).get('error') and not competitors['errors'] and not scanner.get('error') and not money.get('error') and not validation.get('error') and not validation.get('verificationFailed') else 1


if __name__=='__main__':
    if len(sys.argv)!=2:
        raise SystemExit('Usage: python3 scripts/daily.py <verified-private-site-origin>')
    credential=getpass.getpass('Sites service credential: ') if sys.stdin.isatty() else sys.stdin.readline().strip()
    if not credential:
        raise SystemExit('No service credential')
    raise SystemExit(run(sys.argv[1],credential))

