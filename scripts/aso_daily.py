"""Collect one real search per market, term and day, shared across saved campaigns."""
from concurrent.futures import ThreadPoolExecutor


def refresh_aso(post, day):
    try:
        plan = post('query', {'resource': 'aso-plan'})
        if plan['day'] != day:
            raise ValueError('Day rollover')
        jobs = plan['jobs']

        def collect(job):
            kind = job['kind']
            payload = {k: v for k, v in job.items() if k != 'kind'}
            try:
                if kind not in ('scan', 'listing', 'explore'):
                    raise ValueError('Unknown job')
                receipt = post('aso-' + kind, dict(payload, day=day))
                if receipt['day'] != day or not receipt['id']:
                    raise ValueError('Invalid receipt')
                return None
            except (OSError, ValueError, KeyError, TypeError) as exc:
                return dict(job, error=type(exc).__name__)

        with ThreadPoolExecutor(max_workers=2) as pool:
            errors = [e for e in pool.map(collect, jobs) if e is not None]
        result = {'day': day, 'scheduled': len(jobs), 'saved': len(jobs) - len(errors), 'errors': errors}
        if errors:
            result['error'] = 'Some scheduled ASO observations could not be collected'
        return result
    except (OSError, ValueError, KeyError, TypeError) as exc:
        return {'error': 'ASO collection plan unavailable (' + type(exc).__name__ + ')'}
