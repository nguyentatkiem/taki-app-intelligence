import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';

const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const sqlite=new DatabaseSync(':memory:');
sqlite.exec(read('drizzle/0019_aso_pacing.sql'));
sqlite.exec('CREATE TABLE rival_snapshots(store TEXT,country TEXT,data_day TEXT,app_id TEXT)');
function stmt(text,values=[]){
 const q=sqlite.prepare(text);
 return {bind:(...args)=>stmt(text,args),first:()=>q.get(...values),all:()=>({results:q.all(...values)}),run:()=>({meta:q.run(...values)})};
}
const db={prepare:q=>stmt(q),batch:async ops=>{
 sqlite.exec('BEGIN');try{for(const op of ops)op.run();sqlite.exec('COMMIT');}catch(err){sqlite.exec('ROLLBACK');throw err;}
}};
const problem=(status,message)=>Object.assign(new Error(message),{status});
let clock=1750000000000;
const now=()=>new Date(clock).toISOString();
const sql=(db,text,...args)=>db.prepare(text).bind(...args);
const list=async(db,text,...args)=>(await sql(db,text,...args).all()).results;
const {guard,status,limits,retry}=new Function('problem','now','sql','list',read('backend/aso-pacing.js')+
 ';return {guard:asoGuardSource,status:asoSourceStatus,limits:asoLimitStates,retry:asoRetryAt}')(problem,now,sql,list);
assert.equal(retry('7200',clock),new Date(clock+7200000).toISOString());
assert.equal(retry(new Date(clock+10800000).toUTCString(),clock),new Date(clock+10800000).toISOString());
assert.equal(retry('invalid',clock),new Date(clock+900000).toISOString());
const vn={store:'ios',country:'VN'},us={store:'ios',country:'US'},day=now().slice(0,10);
const config={store:'ios',terms:['abc'],appId:'1111',peers:['2222']};
let calls=0,release;
const source=()=>{calls++;throw Object.assign(problem(502,'Nguồn trả về HTTP 429.'),{sourceStatus:429,sourceRetryAfter:'7200'});};
const waiting=guard(db,vn,day,'scan','abc',async()=>{await new Promise(resolve=>{release=resolve;});return source();});
await Promise.resolve();await Promise.resolve();
await assert.rejects(guard(db,us,day,'scan','abc',source),e=>e.status===409);
assert.equal(calls,0);
release();
await assert.rejects(waiting,e=>e.status===429);
assert.equal(calls,1);
await assert.rejects(guard(db,us,day,'scan','abc',source),e=>e.status===429);
assert.equal(calls,1);
assert.equal((await limits(db))[0].retryAt,new Date(clock+7200000).toISOString());
assert.equal((await status(db,config,'VN',day)).failures.length,1);
assert.equal((await status(db,config,'US',day)).failures.length,0);
clock+=7200001;
assert.equal(await guard(db,vn,day,'scan','abc',async()=>7),7);
assert.equal((await limits(db)).length,0);
assert.equal((await status(db,config,'VN',day)).failures.length,0);
console.log('ASO limits verified: single in-flight request across markets, Retry-After seconds/date, persisted cooldown and recovery.');
