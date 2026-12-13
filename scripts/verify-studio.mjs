import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(process.argv[2]||fileURLToPath(new URL('../',import.meta.url)));
const overlay=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(existsSync(resolve(overlay,p))?resolve(overlay,p):resolve(root,p),'utf8');
const sqlite=new DatabaseSync(':memory:');
sqlite.exec('PRAGMA foreign_keys=ON');
sqlite.exec(read('drizzle/0011_studio.sql'));
function bound(q,p=[]){return {bind:(...args)=>bound(q,args),run:()=>sqlite.prepare(q).run(...p),first:()=>sqlite.prepare(q).get(...p),all:()=>({results:sqlite.prepare(q).all(...p)})};}
const db={prepare:bound,batch:async ops=>{sqlite.exec('BEGIN');try{ops.forEach(x=>x.run());sqlite.exec('COMMIT');}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
const scope={store:'ios',country:'VN'},env={TAKI_TELEGRAM_TOKEN:'1234:test',TAKI_TELEGRAM_CHAT_ID:'-100123456'};
const appleId='544007664',publisher='281956209',nowDay=new Date(Date.now()+7*3600e3).toISOString().slice(0,10);
const appleLink=id=>'https://apps.apple.com/vn/app/id'+id;
const appleApp=(id,title,released)=>({wrapperType:'software',artistId:Number(publisher),trackId:Number(id),trackName:title,trackViewUrl:appleLink(id),releaseDate:released});
let apps=[appleApp('125000','Known app','2020-01-01')],failSource=false,sendCount=0,sendFail=false,sendPayload;
const fixtureFetch=async (url,init={})=>{
 const s=String(url);
 if(s.startsWith('https://api.telegram.org/')){
  sendCount++;sendPayload=JSON.parse(init.body);if(sendFail)throw Error('Network outcome unknown');
  return Response.json({ok:true});
 }
 if(s.startsWith('https://itunes.apple.com/lookup?')){
  if(failSource)return new Response('',{status:403});
  return Response.json({results:apps});
 }
 if(s===appleLink(appleId)){
  const page={intent:{$kind:'ProductPageIntent',id:appleId,storefront:'vn'},
    data:{title:'Example',developerAction:{title:'Studio X',pageUrl:'https://apps.apple.com/vn/developer/x/id'+publisher},
      shelfMapping:{similarItems:{items:[{adamId:'5555555',title:'Related'},{adamId:appleId,title:'Self'}]}}}};
  return new Response('<script id="serialized-server-data">'+JSON.stringify({data:[page]})+'</script>');
 }
 throw Error('Unexpected external request');
};
const code=['catalog','sources','storage','listing','studio'].map(n=>read('backend/'+n+'.js')).join('\n');
const lib=new Function('fetch',code+'\nreturn {studioApi,studioGoogleProfile,studioPlayCatalog,studioChannels};')(fixtureFetch);
const call=(p,args={},read=false)=>lib.studioApi(db,env,scope,'/studio'+p,args,read);
const profile=await call('-profile',{appId:appleId});assert.deepEqual(profile.similar.map(x=>x.id),['5555555']);
assert.equal(lib.studioChannels({TAKI_SLACK_WEBHOOK:'https://hooks.slack.com.evil.invalid/services/a/b/c'}).slack,false);
await assert.rejects(call('-follow',{appId:appleId,channels:['slack']}),/cấu hình/);
let board=await call('',{},true);assert.equal(board.follows.length,0);
const {id}=await call('-follow',{appId:appleId});
const refresh=()=>call('-refresh',{followId:id});
assert.equal((await refresh()).baseline,true);
assert.equal((await call('',{},true)).events.length,0);
await call('-follow',{followId:id,enabled:true,channels:['telegram']});
apps.push(appleApp('125001','Just released',nowDay),appleApp('125002','Old but newly seen','2019-01-01'));
await refresh();await refresh();
board=await call('',{},true);
assert.equal(board.follows[0].total,3);
assert.deepEqual(board.events.map(e=>[e.app_id,e.kind,e.delivery.telegram]).sort(),
 [['125001','released','pending'],['125002','discovered','pending']]);
assert.equal((await call('-portfolio',{followId:id},true)).rows.length,3);
failSource=true;await assert.rejects(refresh(),/403/);failSource=false;
assert.equal((await call('',{},true)).follows[0].total,3);
await Promise.all([call('-send'),call('-send')]);
assert.equal(sendCount,2);assert.equal(sendPayload.chat_id,env.TAKI_TELEGRAM_CHAT_ID);
assert.equal((await call('-send')).sent,0);
apps.push(appleApp('125003','No ACK',nowDay));await refresh();
sendFail=true;assert.equal((await call('-send')).uncertain,1);assert.equal((await call('-send')).uncertain,0);
sendFail=false;apps.push(appleApp('125004','Opt out',nowDay));await refresh();
await call('-follow',{followId:id,enabled:false});
assert.equal((await call('-send')).sent,0);
apps.push(appleApp('125005','While paused',nowDay));
await call('-follow',{followId:id,enabled:true,channels:[]});
assert.equal((await refresh()).baseline,true);
assert.equal((await call('',{},true)).events.some(e=>e.app_id==='125005'),false);
assert.deepEqual((await call('-plan',{},true)).items,[]);
const pack='com.base.app',base=[],card=id=>[[id],null,null,'Title '+id];
base[0]=['App'];base[68]=['Studio',[null,null,null,null,[null,null,'/store/apps/developer?id=Studio+X']]];base[77]=[pack];
const shelf=(tag,rows)=>{const s=[];s[3]=[null,[[tag,2]]];s[21]=[rows];return s;};
const af=(k,data)=>'<script>AF_initDataCallback({key: \''+k+'\',data:'+JSON.stringify(data)+', sideChannel: {}});</script>';
const detail=af('ds:5',[null,[null,null,base]])+af('ds:8',[null,[null,[shelf('more_by_123',[card('com.other.publisher')]),shelf('similar_apps_APPLICATION',[card('com.real.similar')])]]]);
const gp=lib.studioGoogleProfile(detail,{store:'android',country:'VN'},pack);
assert.equal(gp.publisherId,'Studio X');assert.deepEqual(gp.similar.map(a=>a.id),['com.real.similar']);
const section=[],own=card('com.brand.product'),other=card('com.other.studio');own[14]='Studio X';other[14]='Studio Y';section[22]=[[[own],[other]]];
const cat=lib.studioPlayCatalog(af('ds:3',[[null,[section]]]),{store:'android',country:'VN'},'Studio X');
assert.deepEqual(cat.rows.map(a=>a.id),['com.brand.product']);
console.log('Studio verified: both storefront schemas, first observation, chronology, consent, retries, scoped catalogs, delivery deduplication and errors.');
