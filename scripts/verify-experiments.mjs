import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const conn=new DatabaseSync(':memory:');
conn.exec('PRAGMA foreign_keys=ON');
conn.exec(read('drizzle/0018_experiments.sql'));
conn.exec('CREATE TABLE trending_charts(country TEXT,collection TEXT,data_day TEXT)');
const bound=(q,v=[])=>({
 bind:(...args)=>bound(q,args),first:async()=>conn.prepare(q).get(...v),
 all:async()=>({results:conn.prepare(q).all(...v)}),run:async()=>({meta:conn.prepare(q).run(...v)}),
 execute:()=>conn.prepare(q).run(...v)
});
const db={prepare:q=>bound(q),batch:async statements=>{
 conn.exec('BEGIN IMMEDIATE');
 try{const results=statements.map(q=>q.execute());conn.exec('COMMIT');return results;}
 catch(error){conn.exec('ROLLBACK');throw error;}
}};
const day='2026-12-10',day2='2026-12-11',stamp='2026-12-13T02:00:00Z';
let score=65;
const live=async(_db,country,day)=>({country,day,cards:country==='VN'?[
 {key:'abc',name:'A',marketScore:20,evidenceScore:score},
 {key:'def',name:'B',marketScore:99,evidenceScore:0},
 {key:'ghi',name:'C',marketScore:20,evidenceScore:1}]:[]});
const problem=(status,message)=>Object.assign(Error(message),{status});
const globals={
 sql:(db,q,...v)=>db.prepare(q).bind(...v),list:async(db,q,...v)=>(await db.prepare(q).bind(...v).all()).results,
 now:()=>stamp,observedDay:()=>stamp.slice(0,10),problem,
 required:(x,m)=>{if(typeof x!=='string'||!x.trim()||x.length>m)throw problem(422,'required');return x.trim();},
 nicheDay:d=>{if(d>stamp.slice(0,10)||new Date(d).toISOString().slice(0,10)!==d)throw problem(422,'date');return d;},
 validationBoard:live,validationBrief:(b,c)=>b.day+' '+c.key+' score '+c.evidenceScore
};
const {experimentApi,experimentCardResults}=new Function(...Object.keys(globals),read('backend/experiments.js')+';return {experimentApi,experimentCardResults};')(...Object.values(globals));
const call=(p,data={},reading=false,country='VN',d=null)=>experimentApi(db,{country},d,data,p,reading);
const fail=(operation,status)=>assert.rejects(operation,e=>e.status===status);
const id=crypto.randomUUID(),id2=crypto.randomUUID(),id3=crypto.randomUUID();
const start={id,briefDay:day,startDay:day,owner:'R&D',hypothesis:'Tự sửa ảnh',key:'abc'};
assert.deepEqual((await call('/experiment-report',{},true)).ideas,[]);
assert.equal((await call('/experiments',{},true,'VN',day)).ideas.length,3);
await fail(call('/experiment-start',{...start,key:'absent'}),404);
await fail(call('/experiment-start',start,false,'US'),404);
await fail(call('/experiment-start',{...start,startDay:'2026-12-09'}),422);
await Promise.all([call('/experiment-start',start),call('/experiment-start',start)]);
await fail(call('/experiment-start',{...start,owner:'another'}),409);
assert.equal(conn.prepare('SELECT COUNT(*) n FROM mvp_editions').get().n,1);
assert.equal(conn.prepare('SELECT COUNT(*) n FROM mvp_experiments').get().n,1);
assert.equal(conn.prepare('SELECT COUNT(*) n FROM mvp_briefs').get().n,3);
score=99;
const trial=await call('/experiment-detail',{id},true);
assert.equal(trial.evidence_score,65);assert.match(trial.brief,/score 65$/);
await fail(call('/experiment-detail',{id},true,'US'),404);
await call('/experiment-start',{...start,key:'def',id:id2});
assert.equal((await call('/experiment-detail',{id:id2},true)).evidence_score,0);
const result={id,revision:1,resultDay:day2,sample:5,completed:2,paid:3,evidence:'Báo cáo nhóm thử số 3',decision:'iterate'};
await fail(call('/experiment-finish',{...result,sample:null}),422);
await fail(call('/experiment-finish',{...result,paid:6}),422);
await fail(call('/experiment-finish',{...result,resultDay:'2026-12-09'}),422);
await fail(call('/experiment-finish',{...result,revision:4}),409);
await Promise.all([call('/experiment-finish',result),call('/experiment-finish',result)]);
await fail(call('/experiment-finish',{...result,revision:2,paid:4}),409);
await call('/experiment-finish',{...result,id:id2,paid:0,completed:0,sample:0,decision:'stop'});
const first=await call('/experiment-report',{},true,'VN',day);
assert.equal(first.ideas.length,3);assert.equal(first.withOutcomes,2);assert.equal(first.withPayers,1);
assert.equal(first.ideas[0].idea_key,'abc');assert.equal(first.ideas[0].payingRate,0.6);
assert.equal(first.ideas.find(i=>i.idea_key==='ghi').paid,null);
assert.equal(first.ideas.find(i=>i.idea_key==='def').paid,0);
assert.equal(first.ideas.find(i=>i.idea_key==='def').payingRate,null);
await call('/experiment-start',{...start,id:id3,briefDay:day2,startDay:day2});
assert.equal((await call('/experiment-report',{limit:1},true)).ideas[0].evidence_score,65);
assert.equal((await call('/experiment-report',{limit:1},true,'VN',day2)).ideas[0].evidence_score,99);
const pending=(await experimentCardResults(db,'VN',day)).get('abc');
assert.equal(pending.tested,0); assert.equal(pending.paid,null);
const settled=(await experimentCardResults(db,'VN',day2)).get('abc');
assert.equal(settled.paid,3);assert.equal(settled.decision,'iterate');assert.equal(settled.started,2);
assert.equal((await call('/experiments',{},true,'VN',day)).frozen,true);
assert.equal((await call('/experiments',{},true,'US',day)).ideas.length,0);
await fail(call('/experiments',{offset:-1},true),422);
await fail(call('/experiment-report',{limit:51},true),422);
console.log('MVP experiments passed: frozen scores and source, trial linkage, immutable outcomes, retry and concurrency, scope, dates, missing vs zero, paying rates and top-idea ranking.');
