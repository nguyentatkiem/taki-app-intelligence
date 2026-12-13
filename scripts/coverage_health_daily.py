"""Retry today's due scopes when the source allows it, and report remaining gaps."""
def recover_missing_charts(post, day, limit=8):
    def board():
        result = post('query', {'resource': 'coverage-health', 'span': 7})
        if result['today'] != day:
            raise ValueError('Coverage day rollover')
        return result
    if not 0 <= limit <= 8:
        raise ValueError('Expected 0–8 recovery requests')
    before = board()
    jobs = [r for r in before['rows'] if r['retry']]
    jobs.sort(key=lambda r: (r['country'] != 'VN', r['latest'] or '', r['key']))
    attempts = []
    for row in jobs[:limit]:
        scope = {k: row[k] for k in ('store', 'country', 'collection', 'category')}
        try:
            receipt = post('coverage-health-retry', dict(scope, day=day))
            recovered = bool(receipt.get('id') and receipt['day'] == day and receipt['matched'])
            attempts.append(dict(scope, status='observed' if recovered else 'older_source',
                                 sourceDay=receipt['day'], id=receipt['id']))
        except (OSError, ValueError, KeyError, TypeError) as exc:
            attempts.append(dict(scope, status='unavailable', reason=type(exc).__name__))
    after = board() if attempts else before
    missing = [r['key'] for r in after['rows'] if r['status'] in ('error', 'overdue', 'source_older')]
    return {'day': day, 'attempted': attempts, 'missingToday': missing, 'missingLogDays': after['unrecorded']}
