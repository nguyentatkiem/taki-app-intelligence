import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {openDatabase} from './local.mjs';

const env={DB:openDatabase(':memory:')},country='VN',term='Ứng dụng nào giúp học AI?',brand='TAKI';
async function request(route,body={},status=200){
 const result=await worker.fetch(new Request('https://taki.example/api/'+route,{method:'POST',
  headers:{'Content-Type':'application/json'},body:JSON.stringify({country,...body})}),env);
 const value=await result.json();
 assert.equal(result.status,status,value.error);
 return value;
}
const get=(body={})=>request('query',{resource:'visibility',...body});
const monitor=await request('visibility-create',{term,brand,aliases:['TAKI+']});
const args={monitorId:monitor.id},stamp=new Date().toISOString();
const base={search_metadata:{id:'fixture123',status:'Success',processed_at:stamp},
 search_parameters:{q:term,gl:'vn',hl:'vi',engine:'google_ai_mode'},
 text_blocks:[{type:'list',list:[{text_blocks:[{snippet:'Ứng dụng TAKI+ phù hợp. Hệ TAKING cũng được biết đến.'}]}]}],
 references:[{link:'javascript:void(0)',title:'Unsafe'},{link:'https://example.com/r',title:'TAKI news'}]};
assert.equal((await get()).budget.configured,false);
assert.equal((await request('query',{resource:'visibility-plan'})).items.length,0);
await request('visibility-collect',args,409);
const sample=await request('visibility-import',{...args,raw:base});
assert.equal(sample.sourceId,'fixture123');
await request('visibility-import',{...args,raw:base});
await request('visibility-import',{...args,raw:{...base,search_parameters:{...base.search_parameters,gl:'us'}}},422);
await request('visibility-import',{...args,raw:{...base,search_metadata:{...base.search_metadata,status:'Error'}}},422);
await request('visibility-import',{...args,raw:{...base,search_metadata:{...base.search_metadata,id:'fixture124'},text_blocks:[]}});
await request('visibility-import',{...args,raw:{...base,search_metadata:{...base.search_metadata,id:'fixture125'},text_blocks:[{snippet:'Ứng dụng khác.'}]}});
const board=await get(args);
assert.deepEqual([board.history[0].samples,board.history[0].answers,board.history[0].hit],[3,2,1]);
assert.equal(board.rows.find(x=>x.source_id==='fixture123').mentions,1);
assert.equal(board.rows.find(x=>x.source_id==='fixture125').mentions,0);
assert.equal(board.rows.find(x=>x.source_id==='fixture123').citations.length,1);
assert.equal((await get({country:'US'})).rows.length,0);

env.SERPAPI_KEY='fixture_only';env.TAKI_VISIBILITY_DAILY_CALLS='1';
const {id:other}=await request('visibility-create',{term,brand:'Other'});
await request('visibility-opt-in',{...args,enabled:true});
await request('visibility-opt-in',{monitorId:other,enabled:true});
assert.equal((await request('query',{resource:'visibility-plan'})).items.length,1);
let calls=0;const originalFetch=globalThis.fetch;
try{
 globalThis.fetch=async u=>{
  calls++;const url=new URL(u);
  assert.equal(url.hostname,'serpapi.com');assert.equal(url.searchParams.get('q'),term);
  return new Response(JSON.stringify({...base,search_metadata:{...base.search_metadata,id:'fixture126'}}));
 };
 const collected=await Promise.all([request('visibility-collect',args),request('visibility-collect',{monitorId:other})]);
 assert.deepEqual(collected.map(x=>x.status).sort(),['answer','skipped']);
 assert.equal((await request('visibility-collect',args)).status,'skipped');
 assert.equal(calls,1);
 assert.equal((await request('query',{resource:'visibility-plan'})).items.length,0);
}finally{globalThis.fetch=originalFetch;}
console.log('Google AI Mode imports, scoped histories, mention matching, opt-in and concurrent budget passed.');
