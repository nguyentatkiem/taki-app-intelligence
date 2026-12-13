"""Scan verified publisher catalogs and deliver explicitly enabled notifications."""
def refresh_studios(post):
    result = {'captured': 0, 'errors': []}
    try:
        plan = post('query', {'resource': 'studio-plan'})
        for item in plan['items']:
            try:
                receipt = post('studio-refresh', item)
                if receipt['id'] != item['followId'] or receipt['count'] < 1:
                    raise ValueError('Unexpected studio receipt')
                result['captured'] += 1
            except (OSError, KeyError, TypeError, ValueError) as error:
                result['errors'].append({'follow': item.get('followId'), 'reason': type(error).__name__})
        result['delivery'] = post('studio-send', {})
        if any(result['delivery'].get(key) for key in ('failed', 'uncertain', 'blocked')):
            result['errors'].append({'reason': 'Check studio delivery status'})
    except (OSError, KeyError, TypeError, ValueError) as error:
        result['errors'].append({'reason': type(error).__name__})
    return result
