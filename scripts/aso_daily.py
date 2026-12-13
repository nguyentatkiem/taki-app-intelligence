"""Collect saved ASO observations with a shared cooldown across queries in each store."""
import json
import time
import urllib.error


def collect_aso_jobs(post, day, jobs, limits=(), sleep=time.sleep, interval=4):
    # The API also serializes collection per store across independent clients.
    paused = {s['store']: s.get('retryAt') for s in limits}
    last_started = {}
    result = {'day': day, 'scheduled': len(jobs), 'saved': 0, 'deferred': 0, 'errors': []}
    for job in jobs:
        kind, store = job['kind'], job['store']
        if store in paused:
            result['deferred'] += 1
            continue
        if kind not in ('scan', 'listing', 'explore'):
            raise ValueError('Unknown ASO job')
        elapsed = time.monotonic() - last_started.get(store, float('-inf'))
        if elapsed < interval:
            sleep(interval - elapsed)
        last_started[store] = time.monotonic()
        payload = {key: value for key, value in job.items() if key != 'kind'}
        try:
            receipt = post('aso-' + kind, dict(payload, day=day))
            if receipt.get('day') != day or not receipt.get('id'):
                raise ValueError('Invalid receipt')
            result['saved'] += 1
        except urllib.error.HTTPError as exc:
            try:
                reason = str(json.loads(exc.read(1024)).get('error', ''))[:220]
            except (OSError, ValueError, AttributeError):
                reason = ''
            result['errors'].append(dict(job, http=exc.code, reason=reason))
            # Also recognize a 429 forwarded as HTTP 502 by older hosted Workers.
            if exc.code == 429 or 'HTTP 429' in reason:
                paused[store] = reason
        except (OSError, ValueError, KeyError, TypeError) as exc:
            result['errors'].append(dict(job, reason=type(exc).__name__))
    result['pausedStores'] = paused
    if result['errors'] or result['deferred']:
        result['error'] = 'Some ASO observations are pending; stored samples remain available'
    return result


def refresh_aso(post, day):
    try:
        plan = post('query', {'resource': 'aso-plan'})
        if plan['day'] != day:
            raise ValueError('Day rollover')
        return collect_aso_jobs(post, day, plan['jobs'], plan.get('sourceLimits', ()))
    except (OSError, ValueError, KeyError, TypeError) as exc:
        return {'error': 'ASO collection plan unavailable (' + type(exc).__name__ + ')'}
