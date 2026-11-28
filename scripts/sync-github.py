"""Refresh the public portfolio snapshot using an authenticated GitHub CLI."""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
import json
import subprocess
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[1]
OWNER = 'princecherry9905'


def api(endpoint, *args):
    output = subprocess.check_output(['gh', 'api', endpoint, *args], timeout=60)
    return json.loads(output)


def pages(endpoint, **query):
    result = []
    for page in range(1, 100):
        params = urlencode(dict(query, per_page=100, page=page))
        data = api(f'{endpoint}?{params}')
        if isinstance(data, dict) and data.get('incomplete_results'):
            raise ValueError('GitHub returned an incomplete search')
        rows = data['items'] if isinstance(data, dict) else data
        result.extend(rows)
        if len(rows) < 100:
            if isinstance(data, dict) and data['total_count'] > len(result):
                raise ValueError('Search result exceeds GitHub search limits')
            return result
    raise ValueError('Too many pages')


def repository(row):
    fields = 'name full_name html_url description homepage topics fork stargazers_count forks_count updated_at created_at language'
    return {**{key: row[key] for key in fields.split()}, 'languages': api(row['languages_url'].split('api.github.com/')[1])}


def history(kind):
    query = f'is:public is:{kind} author:{OWNER} -user:{OWNER}'
    rows = pages('search/issues', q=query, sort='created', order='desc')
    return [dict(repo=r['repository_url'].split('/repos/')[1], title=r['title'],
                 url=r['html_url'], number=r['number'], created=r['created_at'],
                 state=r['state'], reason=r.get('state_reason'),
                 merged=r.get('pull_request', {}).get('merged_at')) for r in rows]


def main():
    repos = pages(f'users/{OWNER}/repos', type='owner', sort='updated')
    with ThreadPoolExecutor(max_workers=4) as pool:
        repos = list(pool.map(repository, [r for r in repos if not r['private']]))
    calendar = api('graphql', '-f', 'query={user(login:"'+OWNER+'"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}')['data']['user']['contributionsCollection']['contributionCalendar']
    events = api(f'users/{OWNER}/events/public?per_page=24')
    activity = [dict(type=e['type'], repo=e['repo']['name'], date=e['created_at'],
                     url=(e['payload'].get('pull_request') or e['payload'].get('issue') or {}).get('html_url'))
                for e in events if e['public']]
    result = dict(updated=datetime.now(timezone.utc).isoformat(), repos=repos, prs=history('pr'),
                  issues=history('issue'), calendar=calendar, activity=activity)
    target = ROOT/'data/github.json'
    tmp = target.with_suffix('.tmp')
    tmp.write_text(json.dumps(result, ensure_ascii=False, separators=(',', ':'))+'\n')
    tmp.replace(target)


if __name__ == '__main__':
    main()
