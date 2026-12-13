import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {openDatabase} from './local.mjs';
const DB=openDatabase(':memory:');
async function run(endpoint,body,status=200){
 const req=new Request('https://app.example/api/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const res=await worker.fetch(req,{DB}),d=await res.json();
 assert.equal(res.status,status,d.error||endpoint);return d;
}
const get=(params={},status=200)=>run('query',{resource:'scanner',...params},status);
const plan=await run('query',{resource:'plan'}),day=plan.day;
const ago=n=>new Date(Date.parse(day)-n*86400000).toISOString().slice(0,10);
const targets=plan.items.filter(s=>s.category==='all'&&s.collection==='top_free');
assert.equal(targets.length,64);
assert.equal((await get()).counts.positions,0);
await run('scanner-save',{day},409);
await get({resource:'scanner-save'},400);
await get({edition:'a'.repeat(64)},404);
await get({day:'2026-02-30'},422);
const seed=async(store,country,offset,depth,source='test',revision=0)=>{
 const d=ago(offset),chart=[store,country,d,revision].join('_'),key=targets.findIndex(x=>x.store===store&&x.country===country);
 const stamp=new Date(Date.parse(d)+revision*60000).toISOString();
 await DB.prepare('INSERT INTO trending_charts(id,store,country,data_day,observed_at,source,depth,verified_depth,digest) VALUES(?,?,?,?,?,?,?,?,?)')
 .bind(chart,store,country,d,stamp,source,Math.min(100,depth),depth,chart).run();
 const add=DB.prepare('INSERT INTO trending_chart_entries(chart_id,rank,app_id,title,publisher,released) VALUES(?,?,?,?,?,?)');
 const items=Array.from({length:depth},(_,i)=>{
  const rank=i+1;
  const slot=country==='VN'?(rank===75?1:rank===140?2:0):(offset===1?(rank===31?1:rank===55?2:0):offset===7?(rank===48?1:0):rank<=2?rank:0);
  const id=slot?String(12345600+slot):String(20000000+key*10000+rank);
  const name=slot?(slot===1?'PineDrama':'Short Drama'):country==='VN'?'Other '+rank:rank%2?'Video Editor '+rank:'Photo Editor '+rank;
  return add.bind(chart,rank,store==='ios'?id:'test.app'+id,name,'Sample',store==='ios'&&slot===1?ago(19):null);
 });
 await DB.batch(items);
};
await seed('ios','US',0,100);await seed('ios','JP',0,100);
await seed('ios','VN',0,50);
const sparse=await get();
assert.equal(sparse.counts.gaps,0);assert.equal(sparse.counts.rare,0);
assert.ok(sparse.records.every(a=>!a.full&&a.gap==='missing'));
const partial=await run('scanner-save',{day,previewId:sparse.id});
assert.equal(partial.counts.positions,250);
for(const {store,country} of targets){
 if(store==='ios'&&['US','JP'].includes(country))continue;
 await seed(store,country,0,country==='VN'&&store==='android'?200:100,'test',1);
}
await seed('ios','US',1,100);await seed('ios','US',7,100);await seed('ios','JP',1,100,'other source');
await seed('android','US',1,100,'other source');
await run('scanner-save',{day,previewId:sparse.id},409);
const board=await get({day}),c=board.counts;
assert.equal(board.created,null);assert.equal(c.positions,6400);assert.equal(c.complete,32);
assert.equal(c.comparable,1);assert.equal(c.fresh,1);assert.equal(c.fast,2);
assert.equal(c.rare,6);assert.equal(c.gaps,4);assert.equal(c.outside,2);
assert.equal(board.top.length,100);assert.equal(new Set(board.top).size,100);
assert.ok(board.records.every((a,i,arr)=>a.score<=a.known&&a.known<=100&&(!i||arr[i-1].score>=a.score)));
const ios=board.records.find(x=>x.ref==='ios|12345601');
assert.equal(ios.gap,'lower');assert.equal(ios.vnRank,75);assert.ok(ios.burst&&ios.recent);
assert.deepEqual(ios.ranks.find(x=>x[0]==='US'),['US',1,30,47,0]);
assert.equal(ios.ranks.find(x=>x[0]==='JP')[2],null);
const android=board.records.find(x=>x.ref==='android|test.app12345602');
assert.equal(android.gap,'outside');assert.equal(android.vnRank,140);assert.equal(android.burst,false);
const receipt=await run('scanner-save',{day,previewId:board.id});
assert.deepEqual(receipt,await run('scanner-save',{day}));
assert.deepEqual(receipt,await get({edition:board.id,receipt:true}));
assert.equal((await get({edition:partial.id})).counts.positions,250);
await get({edition:board.id,day:ago(1)},404);
const frozen=await get({edition:board.id});
assert.equal(frozen.archive.length,2);assert.deepEqual(frozen.records,board.records);
const pack=await run('scanner-spec',{edition:board.id,ref:ios.ref,day});
assert.equal(pack.files.length,14);assert.ok(pack.files[13].content.includes(board.id));
assert.equal(pack.source,board.id);
const json=JSON.parse(pack.files.find(f=>f.name.startsWith('10_')).content);
assert.ok(json.references.length>=2&&json.references.every(a=>a.country&&a.chart.includes(a.country)));
assert.ok(json.references.every(a=>a.store===ios.store));
assert.equal(json.country,'VN');
await run('scanner-spec',{edition:board.id,ref:'fake'},422);
const zip=await worker.fetch(new Request('https://app.example/scanner/'+board.id+'.zip'),{DB});
assert.equal(zip.status,200);assert.equal(zip.headers.get('Content-Type'),'application/zip');
assert.ok((await zip.arrayBuffer()).byteLength>10000);
console.log('Passed 32-market scanner, 6,400 positions, rank cutoffs, source isolation, day snapshots, CEO report and one-click spec.');

