import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {openDatabase} from './local.mjs';

const env={DB:openDatabase(':memory:')};
async function rpc(method,params,extra={}){
  const response=await worker.fetch(new Request('http://localhost/mcp',{
    method:'POST',headers:{'Content-Type':'application/json',...extra},
    body:JSON.stringify({jsonrpc:'2.0',id:17,method,params})
  }),env);
  return {status:response.status,body:await response.json()};
}
assert.deepEqual((await rpc('server/discover')).body.result.supportedVersions,['2026-07-28']);
assert.equal((await rpc('initialize',{protocolVersion:'2025-06-18'})).body.result.protocolVersion,'2025-06-18');
const {tools}= (await rpc('tools/list')).body.result;
assert.equal(tools.length,5);
assert.ok(tools.every(t=>t.annotations.readOnlyHint&&t.inputSchema.additionalProperties===false));
const args={store:'ios',country:'VN'};
for (const [name,values] of [
  ['chart_leaders',args],['app_rank_history',{...args,appId:'1234567'}],
  ['keyword_positions',{...args,term:'vẽ'}],['idea_evidence',{country:'VN'}],['mvp_results',{country:'VN'}]
]){
  const answer=(await rpc('tools/call',{name,arguments:values})).body;
  assert.equal(answer.result.isError,undefined,JSON.stringify(answer));
  JSON.parse(answer.result.content[0].text);
}
const missing=(await rpc('tools/call',{name:'keyword_positions',arguments:args})).body.result;
assert.equal(missing.isError,true);
const active=(await rpc('tools/call',{name:'scan',arguments:args})).body.error;
assert.equal(active.code,-32602);
for(const fields of [{limit:100},{day:'2026-02-31'},{region:'bad'}]){
  assert.equal((await rpc('tools/call',{name:'chart_leaders',arguments:{...args,...fields}})).body.result.isError,true);
}
assert.equal((await rpc('tools/list',{}, {Origin:'https://another.example'})).status,403);
const day='2026-12-13';
await env.DB.prepare('INSERT INTO trending_charts(id,store,country,data_day,observed_at,source,depth,digest) VALUES(?,?,?,?,?,?,?,?)').bind('snap','ios','VN',day,day,'fixture',1,'abc').run();
await env.DB.prepare('INSERT INTO trending_chart_entries(chart_id,rank,app_id,title) VALUES(?,?,?,?)').bind('snap',1,'1234567','Test app').run();
const lookup=async(name,fields)=>JSON.parse((await rpc('tools/call',{name,arguments:fields})).body.result.content[0].text);
assert.equal((await lookup('chart_leaders',{...args,day})).rows[0].rank,1);
assert.equal((await lookup('app_rank_history',{...args,day,days:1,appId:'1234567'})).rows[0].chart_id,'snap');
assert.equal((await lookup('chart_leaders',{...args,country:'JP',day})).rows.length,0);
console.log('Passed private read-only MCP discovery, scoped tools, missing observations and dated evidence.');
