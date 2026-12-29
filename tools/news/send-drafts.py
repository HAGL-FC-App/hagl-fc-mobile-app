"""Pass only newly discovered articles to the draft-only Render endpoint."""
import json
import os
import time
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, build_opener, HTTPRedirectHandler

API = 'https://hagl-fc-api-2w22.onrender.com/api/v1/news-intake'


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


opener = build_opener(NoRedirect)
items = json.loads(Path('inbox/new.json').read_text(encoding='utf-8'))
created = 0
for start in range(0, max(1, len(items)), 15):
    batch = [dict(title=x['title'], url=x['sources'][0]['sourceUrl'],
                  thumbnail=x['thumbnail'], summary=x['sourcePreview'][:900])
             for x in items[start:start+15]]
    for attempt in range(3):
        try:
            token_request = Request(
                os.environ['ACTIONS_ID_TOKEN_REQUEST_URL'] + '&' + urlencode({'audience': API}),
                headers={'Authorization': 'Bearer ' + os.environ['ACTIONS_ID_TOKEN_REQUEST_TOKEN']},
            )
            with opener.open(token_request, timeout=25) as response:
                token = json.load(response)['value']
            print('::add-mask::' + token)
            req = Request(API, data=json.dumps({'items': batch}, ensure_ascii=False).encode(),
                          headers={'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token})
            with opener.open(req, timeout=100) as response:
                result = json.load(response)['data']
            if result['received'] != len(batch):
                raise ValueError('Incomplete receipt')
            created += result['created']
            break
        except Exception as exc:
            print(f"Attempt {attempt+1}: {type(exc).__name__}, HTTP {getattr(exc, 'code', '-')}")
            if attempt == 2:
                raise SystemExit('Draft delivery failed')
            time.sleep(15)
report = f'Admin Web: {len(items)} sent, {created} drafts created. No automatic publishing.'
print(report)
with open(os.environ['GITHUB_STEP_SUMMARY'], 'a', encoding='utf8') as f:
    print(report, file=f)
