import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {DatabaseSync} from 'node:sqlite';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const connection=new DatabaseSync(':memory:');
connection.exec(read('drizzle/0012_market_evidence.sql'));
const wrap=(statement,values=[])=>({
  bind:(...args)=>wrap(statement,args),first:async()=>statement.get(...values),run:async()=>statement.run(...values),
  all:async()=>({results:statement.all(...values)}),execute:()=>statement.run(...values)
});
const db={
  prepare:s=>wrap(connection.prepare(s)),
  batch:async statements=>{
    connection.exec('BEGIN');
    try{const out=statements.map(x=>x.execute());connection.exec('COMMIT');return out;}
    catch(e){connection.exec('ROLLBACK');throw e;}
  }
};
let calls=0,reply;
const sandbox={URL,AbortSignal,crypto,TextEncoder,fetch:async(url,init)=>{calls++;return reply(url,init);}};
vm.createContext(sandbox);
for(const file of ['backend/catalog.js','backend/sources.js','backend/storage.js','backend/market-evidence.js'])vm.runInContext(read(file),sandbox);
const route=(path,body,env={})=>sandbox.meRoute(db,env,path,path==='/competitive-board',body);
const base={store:'ios',country:'VN',appId:'123456789',provider:'Nguồn thử nghiệm',sourceUrl:'https://example.com/test-reference'};
const first={...base,kind:'onboarding',observedDay:'2025-01-04',externalId:'flow-screen-2',journey:'Lần mở đầu',step:2,label:'Màn hình chọn mục tiêu'};
const second={...first,kind:'paywall',externalId:'flow-screen-3',step:3,label:'Chọn gói'};
const estimate={...base,kind:'revenue',currency:'VND',month:'2025-01',point:90,low:80,high:100,method:'Nguồn cung cấp khoảng'};
assert.equal((await route('/competitive-import',{rows:[first,second,estimate]})).saved,3);
await route('/competitive-import',{rows:[first,{...estimate,point:91}]});
let board=await route('/competitive-board',base);
assert.equal(board.assets.length,2);assert.equal(board.assets[0].step,2);assert.equal(board.monthly[0].point,91);
assert.equal(board.monthly[0].low,80);assert.equal(board.monthly[0].currency,'VND');
assert.equal((await route('/competitive-board',{...base,country:'US'})).monthly.length,0);
await assert.rejects(route('/competitive-import',{rows:[{...first,externalId:'skip'},{...estimate,low:120}]}));
assert.equal((await route('/competitive-board',base)).assets.length,2);
await assert.rejects(route('/competitive-import',{rows:[{...first,sourceUrl:'javascript:alert(1)'}]}));
await assert.rejects(route('/competitive-import',{rows:[{...first,observedDay:'2024-02-30'}]}));
await assert.rejects(route('/competitive-sync',{...base,kind:'revenue',confirmCredits:true,month:'2025-01'}));
const paid={ASOLYTICS_PUBLIC_API_TOKEN:'test-only',PEEKLY_API_KEY:'test-only'};
reply=(url,init)=>{
  assert.equal(url.searchParams.get('country_codes[]'),'VN');assert.equal(url.searchParams.get('date_from'),'2025-01');
  assert.equal(init.headers['X-PUBLIC-API-TOKEN'],'test-only');assert.equal(init.redirect,'error');
  return Response.json({data:{countries:[{code:'VN',history:[{period:'2025-01',installs:0}]}]}});
};
const args={...base,kind:'downloads',month:'2025-01',confirmCredits:true};
await Promise.all([route('/competitive-sync',args,paid),route('/competitive-sync',args,paid).catch(e=>assert.equal(e.status,409))]);
assert.equal((await route('/competitive-sync',args,paid)).cached,true);assert.equal(calls,1);
reply=(url,init)=>{
  assert.equal(url.pathname,'/api/v1/apps/provider-01/ads');assert.equal(init.headers.Authorization,'Bearer test-only');
  return Response.json({ads:[{ad_id:'creative01',title:'Spot A',first_seen:'2025-01-20',image_url:'https://example.com/a.png'}]});
};
await route('/competitive-sync',{...base,kind:'ad',providerId:'provider-01',confirmCredits:true},paid);
reply=()=>Response.json({data:{countries:[{code:'VN',history:[{period:'2025-01',revenue:null}]}]}});
await route('/competitive-sync',{...args,kind:'revenue'},paid);
board=await route('/competitive-board',base,paid);
assert.equal(board.assets.find(x=>x.kind==='ad').country,'ZZ');assert.ok(board.assets.find(x=>x.kind==='ad').media_url);
assert.equal(board.monthly.find(x=>x.metric==='downloads').point,0);
assert.equal(board.monthly.find(x=>x.provider==='Asolytics'&&x.metric==='revenue').point,null);
reply=()=>new Response(null,{status:402});
const bad={...args,month:'2025-02'};
await assert.rejects(route('/competitive-sync',bad,paid),/402/);
await assert.rejects(route('/competitive-sync',bad,paid),e=>e.status===409);
connection.close();
console.log('OK · market evidence: dated journeys, monthly estimates, missing vs zero, provider contracts, regions, transaction and retry.');
