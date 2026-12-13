import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {openDatabase} from './local.mjs';
const DB=openDatabase(':memory:');
async function api(path,data,status=200){
 const response=await worker.fetch(new Request('https://aso.example/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}),{DB});
 const value=await response.json();assert.equal(response.status,status,JSON.stringify(value).slice(0,350));return value;
}
const board=(q={})=>api('query',{resource:'aso-board',...q});
const plan=(id)=>api('query',{resource:'aso-plan',campaignId:id});
const day=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
const shift=n=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
const appId='111111',peer='222222',term='voice memo';
const input={name:'Test',store:'ios',markets:['vn','US'],peers:[peer],terms:['  Voice   Memo  '],appId,active:true};
assert.equal((await board()).selected,null);
const {id}=await api('aso-save',input);
assert.equal((await api('aso-save',input)).id,id);
await api('aso-save',{...input,peers:[appId]},422);
await api('aso-save',{...input,markets:['ZZ']},400);
await api('aso-save',{...input,campaignId:id,revision:999},409);
async function scan(date,keyword,ids,at='05',country='VN'){
 const rows=ids.map((id,i)=>({id,rank:i+1,name:id===peer?'Voice Memo Pro':'Record Sound'}));
 await DB.prepare('INSERT INTO keyword_scans VALUES(?,?,?,?,?,?,?)').bind(crypto.randomUUID(),'ios',country,keyword,keyword,date+'T'+at+':00:00Z',JSON.stringify(rows)).run();
}
async function snapshot(date,title){
 const profile={title,assets:[],releases:[]};
 await DB.prepare('INSERT INTO rival_snapshots VALUES(?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),'ios','VN',appId,date,date+'T04:00:00Z','direct',JSON.stringify(profile)).run();
}
await scan(shift(-4),term,[appId,peer]);
await scan(shift(-1),term,[peer,appId],'04');
await scan(shift(-1),term,[appId,peer],'08'); // later same-day result wins
await scan(shift(-1),'record audio',[peer]);
await scan(shift(-1),'foreign only',[peer],'06','US');
await snapshot(shift(-4),'Before'); await snapshot(shift(-1),'After');
const network=globalThis.fetch;let searches=0;
globalThis.fetch=async (url)=>{
 const u=new URL(url);
 if(u.hostname==='itunes.apple.com'&&u.pathname==='/search'){searches++;return Response.json({results:[{trackId:peer,trackName:'Voice Memo Pro'},{trackId:appId,trackName:'Record Sound'}]});}
 if(u.hostname==='itunes.apple.com'&&u.pathname==='/lookup')return Response.json({results:[{trackId:appId,trackName:'After',trackViewUrl:'https://apps.apple.com/vn/app/id'+appId,version:'1.0',price:0}]});
 return new Response('',{status:503});
};
try{
 assert.equal((await plan(id)).jobs.length,6);
 const params={store:'ios',country:'VN',day,term};
 const receipt=await api('aso-scan',params);assert.equal(receipt.depth,2);
 assert.equal((await api('aso-scan',params)).id,receipt.id);assert.equal(searches,1);
 await api('aso-scan',{...params,day:shift(-1)},409);
 await api('aso-scan',{...params,term:'untracked'},409);
 assert.ok((await api('aso-listing',{appId,day})).id);
 assert.equal((await plan(id)).jobs.length,4);
 const older=shift(-1);
 await DB.prepare('INSERT INTO rival_snapshots VALUES(?,?,?,?,?,?,?,?)').bind(crypto.randomUUID(),'ios','VN',peer,older,older+'T05:00:00Z','direct',JSON.stringify({title:'Voice Memo Pro Offline',assets:[],releases:[]})).run();
 const explore=(await plan(id)).jobs.filter(j=>j.kind==='explore');
 assert.equal(explore.length,2);
 const discovery=await api('aso-explore',{...explore[0],day});assert.equal(discovery.depth,2);
 assert.ok(!(await plan(id)).jobs.some(j=>j.kind==='explore'&&j.term===explore[0].term));
 await api('aso-explore',{...explore[0],term:'unrelated'},409);
 const b=await board({campaignId:id,period:7});
 assert.equal(b.selected,id);assert.equal(b.term,term);assert.equal(b.period,7);
 assert.equal(b.history.length,3);assert.equal(b.history.at(-1).ranks[appId],2);
 assert.deepEqual(b.alerts.map(x=>x.peer),[peer]);assert.deepEqual(b.matrix[0].alerts,[peer]);
 const gap=b.candidates.find(c=>c.term==='record audio');
 assert.ok(gap.gap&&!gap.tracked&&gap.priority>0);assert.equal(b.candidates.some(c=>c.term==='foreign only'),false);
 assert.ok(b.seeds.some(s=>s.ids.includes(peer)));
 const ev=b.events.find(e=>e.day===shift(-1));
 assert.deepEqual(ev.windows.map(w=>w.windowDays),[7,14,28]);assert.equal(ev.windows[0].pre.mean,1);assert.equal(ev.windows[0].post.mean,1.5);
 assert.equal(ev.windows[0].elapsed,false);assert.equal(ev.windows[0].post.observed,2);
 assert.ok((await board({market:'US'})).candidates.some(c=>c.term==='foreign only'));
 await api('aso-save',{...input,campaignId:id,revision:1,active:false});
 assert.equal((await plan(id)).jobs.length,0);await api('aso-scan',params,409);
 console.log('ASO OK: scheduling, retries, scope isolation, history, overtakes, gaps, listing impact and optimistic edits.');
}finally{globalThis.fetch=network;}
