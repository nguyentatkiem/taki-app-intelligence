"""Collect the day's bounded validation queue and verify each source receipt."""
def refresh_validation(post, day, country='VN', limit=12):
    def board():
        payload = post('query', {'resource': 'validation', 'country': country, 'day': day})
        if payload['day'] != day or payload['country'] != country:
            raise ValueError('Validation scope mismatch')
        return payload

    before = board()
    if not 0 <= limit <= 12:
        raise ValueError('Expected 0–12 tasks')
    attempted = []
    for job in before['batch'][:limit]:
        try:
            args = {k: job[k] for k in ('day', 'country', 'store', 'appId', 'kind', 'chartId')}
            result = post('validation-refresh', args)
            attempted.append({'ref': job['ref'], 'kind': job['kind'], 'status': result['status'],
                              'source': result.get('sourceId'), 'detail': result.get('detail')})
        except (OSError, KeyError, ValueError) as exc:
            attempted.append({'ref': job['ref'], 'kind': job['kind'], 'status': 'failed', 'detail': type(exc).__name__})
    after = board()
    refs = {a['ref']: a for c in after['cards'] for a in c['apps']}
    for r in attempted:
        if r['status'] != 'done':
            continue
        a = refs.get(r['ref'], {})
        source = (a.get('trend', {}).get('current') or {}).get('id') if r['kind'] == 'profile' else a.get('scan')
        if not source or source != r.get('source'):
            r.update(status='failed', detail='Source receipt mismatch')
    picks = [{'name': c['name'], 'market': c['marketScore'], 'evidence': c['evidenceScore'],
              'samples': c['sample'], 'aligned': c['aligned'], 'next': c['action']} for c in after['picks']]
    # A documented store rejection is a partial data result. Receipt and service failures still fail verification.
    incomplete = [r for r in attempted if r['status'] != 'done']
    degraded = len([r for r in incomplete if 'HTTP 403' in (r.get('detail') or '') or 'HTTP 429' in (r.get('detail') or '')])
    return {'day': day, 'country': country, 'counts': after['counts'], 'picks': picks, 'attempted': attempted,
            'sourceLimited': degraded, 'verificationFailed': len(incomplete) - degraded,
            'failed': sum(r['status'] == 'failed' for r in attempted)}

