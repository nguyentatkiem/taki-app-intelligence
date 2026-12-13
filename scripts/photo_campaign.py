"""Register the TAKI photo market benchmark and collect today's App Store observations.

Run: python3 scripts/photo_campaign.py https://YOUR-PRIVATE-SITE [--status] [--receipt PATH]
The service credential is read from a hidden prompt or one line on stdin.
The 20 terms are deliberately identical across both storefronts for comparison.
"""
import argparse
import getpass
import json
from pathlib import Path
import sys
from urllib.parse import urlsplit

from daily import request_json
from aso_daily import collect_aso_jobs


MARKETS = ['VN', 'US']
APPS = {
    '1470373330': 'Remini',
    '1589599169': 'Pixelup',
    '1609584814': 'PicWish',
    '1544212575': 'EnhanceFox',
}
TERMS = [
    'làm nét ảnh', 'phục hồi ảnh cũ', 'khử mờ ảnh', 'tăng độ phân giải ảnh',
    'tô màu ảnh đen trắng', 'chỉnh ảnh ai', 'làm nét khuôn mặt',
    'xóa nhiễu ảnh', 'sửa ảnh bị nhòe', 'phục chế ảnh chân dung',
    'ai photo enhancer', 'restore old photos', 'unblur photo', 'upscale image',
    'colorize black and white photos', 'ai photo editor', 'enhance face',
    'remove photo noise', 'fix blurry photos', 'portrait restoration',
]
CONFIG = {
    'store': 'ios', 'name': 'TAKI AI Photo Studio · đối chiếu với Remini',
    'appId': '1470373330', 'peers': list(APPS)[1:],
    'markets': MARKETS, 'terms': TERMS, 'active': True,
}


def job_key(job):
    if job['kind'] == 'listing':
        return job['kind'], job['country'], job['appId']
    if job['kind'] in ('scan', 'explore'):
        return job['kind'], job['country'], job['term']
    raise ValueError('Unexpected ASO job kind')


def run(post, status_only=False):
    if status_only:
        board = post('query', {'resource': 'aso-board'})
        campaign = next((row['id'] for row in board['campaigns'] if row['name'] == CONFIG['name']
                         and row['store'] == 'ios' and row['appId'] == CONFIG['appId']), None)
    else:
        campaign = post('aso-save', CONFIG)['id']
    if not campaign:
        raise ValueError('Missing campaign ID')
    def plan():
        return post('query', {'resource': 'aso-plan', 'campaignId': campaign})
    initial = plan()
    day = initial['day']
    # Keep the first run confined to the configured terms and four verified IDs.
    expected = {(kind, country, value) for country in MARKETS
                for kind, values in [('scan', TERMS), ('listing', APPS)]
                for value in values}
    jobs = [j for j in initial['jobs'] if j['store'] == 'ios' and job_key(j) in expected]

    if status_only:
        collection = {'scheduled': 0, 'errors': [], 'deferred': 0}
        final = initial
    else:
        collection = collect_aso_jobs(post, day, jobs, initial.get('sourceLimits', ()))
        final = plan()
    if final['day'] != day:
        raise ValueError('Day changed; rerun the campaign collector')
    due = {job_key(j) for j in final['jobs'] if j['store'] == 'ios'}
    result = {'campaignId': campaign, 'name': CONFIG['name'], 'day': day, 'store': 'ios',
              'benchmark': APPS[CONFIG['appId']], 'peers': [APPS[x] for x in CONFIG['peers']],
              'expectedSearches': len(TERMS)*len(MARKETS), 'expectedListings': len(APPS)*len(MARKETS),
              'statusOnly': status_only, 'scheduledNow': collection['scheduled'], 'errors': collection['errors'],
              'deferred': collection['deferred'], 'sourceLimits': final.get('sourceLimits', []), 'markets': {}}
    for market in MARKETS:
        board = post('query', {'resource': 'aso-board', 'campaignId': campaign, 'market': market, 'day': day})
        if board['selected'] != campaign or board['country'] != market or board['day'] != day:
            raise ValueError('Wrong campaign readback')
        current = [m for m in board['matrix'] if m['term'] in TERMS and (m.get('current') or {}).get('day') == day]
        verified_listings = board.get('sourcePacing', {}).get('listingIds')
        if verified_listings is None:
            # Older Servers only expose current-day due jobs for active campaigns.
            active = any(c['id'] == campaign and c['active'] for c in board['campaigns'])
            listing_count = sum(('listing', market, app) not in due for app in APPS) if active else None
        else:
            listing_count = len(set(APPS).intersection(verified_listings))
        result['markets'][market] = {
            'searches': len(current),
            'positions': sum(m['current']['depth'] for m in current),
            'listings': listing_count,
            'appSources': {APPS[app]: 'https://apps.apple.com/'+market.lower()+'/app/id'+app for app in APPS},
            'observations': [{'term': m['term'], **{key: m['current'][key] for key in ('id','depth','ranks')}} for m in current],
        }
    result['complete'] = all(r['searches'] == len(TERMS) and r['listings'] == len(APPS)
                             for r in result['markets'].values())
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('origin', help='Verified origin of the private TAKI Site')
    parser.add_argument('--status', action='store_true', help='Only read saved campaign data and source limits')
    parser.add_argument('--receipt', type=Path, help='Write the full readback as JSON')
    args = parser.parse_args()
    origin = urlsplit(args.origin)
    if (origin.scheme != 'https' or not origin.hostname or origin.username or origin.password
            or origin.path not in ('', '/') or origin.query or origin.fragment):
        parser.error('Supply the HTTPS origin of the private Site')
    credential = getpass.getpass('Site access: ') if sys.stdin.isatty() else sys.stdin.readline().strip()
    if not credential:
        parser.error('Missing Site access')
    def post(path, data):
        return request_json(args.origin.rstrip('/')+'/api/'+path, data, credential)
    result = run(post, status_only=args.status)
    if args.receipt:
        args.receipt.write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    for market in result['markets'].values():
        market.pop('observations')
    print(json.dumps(result, ensure_ascii=False))
    return 0 if result['complete'] else 1


if __name__ == '__main__':
    sys.exit(main())
