"""Collect explicitly enabled AI search monitors inside the server-enforced quota."""
def refresh_visibility(post, day):
    plan = post('query', {'resource': 'visibility-plan'})
    if plan['day'] != day:
        return {'day': day, 'error': 'Ngày ngân sách đã thay đổi', 'attempted': 0}
    results = []
    for item in plan['items']:
        try:
            result = post('visibility-collect', {'monitorId': item['id'], 'country': item['country']})
            results.append({'id': item['id'], 'status': result['status']})
        except (OSError, ValueError, KeyError):
            results.append({'id': item['id'], 'status': 'failed'})
    failed = sum(row['status'] == 'failed' for row in results)
    return {'day': day, 'configured': plan['budget']['configured'], 'attempted': len(results),
            'failed': failed, 'results': results, **({'error': 'AI visibility source failed'} if failed else {})}
