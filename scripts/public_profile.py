"""Export selected public app information to a dated JSON file. No Site access is needed."""
import argparse
import json
from pathlib import Path
import subprocess
import urllib.request
import urllib.parse

BASE = Path(__file__).resolve().parents[1]

def collect(store, country, app_id):
    # Compile the same local modules as the Worker. Store HTML is input data only.
    program = '\n'.join((BASE/'backend'/(part+'.js')).read_text(encoding='utf8')
                        for part in ('catalog','sources','assistant','listing'))
    program += """
import {readFileSync} from 'node:fs';
const [mode,storeCode,place,appCode]=process.argv.slice(1);
const selected=scopeOf({store:storeCode,country:place});
const appID=validId(storeCode,appCode);
if(mode==='url')process.stdout.write(storePage(selected,appID));
else{
 const html=readFileSync(0,'utf8');
 const parser=selected.store==='ios'?parseAppleListing:parsePlayListing;
 const profile=sanitizeListing(parser(html,selected,appID),selected,appID);
 process.stdout.write(JSON.stringify({...profile,captured:new Date().toISOString()}));
}
"""
    def parse(mode, content=''):
        p=subprocess.run(['node','--input-type=module','-e',program,'--',mode,store,country,app_id],
                         input=content,text=True,capture_output=True,timeout=25)
        if p.returncode:
            raise ValueError('Store, country, ID or public page format unavailable')
        return p.stdout
    url=parse('url')
    allowed={'apps.apple.com','play.google.com'}
    info=urllib.parse.urlsplit(url)
    if info.scheme!='https' or info.hostname not in allowed:
        raise ValueError('Unsupported provider')
    with urllib.request.urlopen(url,timeout=30) as response:
        final_url=urllib.parse.urlsplit(response.url)
        if final_url.hostname!=info.hostname or final_url.scheme!='https':
            raise ValueError('Unexpected storefront')
        html=response.read(8000001)
        if len(html)>8000000:
            raise ValueError('Listing too large')
    profile=json.loads(parse('read',html.decode('utf8')))
    if not profile.get('releases'):
        raise ValueError('No confirmed version')
    return profile

if __name__=='__main__':
    cli=argparse.ArgumentParser(description='Export public store metadata for TAKI')
    cli.add_argument('store',choices=['ios','android'])
    cli.add_argument('country')
    cli.add_argument('app_id')
    args=cli.parse_args()
    item=collect(args.store,args.country.upper(),args.app_id)
    target=Path('TAKI_'+item['store']+'_'+item['country']+'_'+item['id']+'.json')
    target.write_text(json.dumps(item,ensure_ascii=False),encoding='utf-8')
    print(target)

