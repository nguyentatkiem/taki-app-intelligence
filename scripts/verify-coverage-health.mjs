import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import vm from 'node:vm';
const testRoot=fileURLToPath(new URL('../',import.meta.url));
const sourceRoot=process.argv[2]||testRoot;
const read=p=>readFileSync(existsSync(resolve(testRoot,p))?resolve(testRoot,p):resolve(sourceRoot,p),'utf8');
const raw=new DatabaseSync(':memory:');
for(const name of ['0000_market','0001_coverage','0002_frequency','0015_coverage_health'])raw.exec(read('drizzle/'+name+'.sql'));
const bound=(q,params=[])=>({bind:(...p)=>bound(q,p),first:()=>raw.prepare(q).get(...params)||null,run:()=>({meta:raw.prepare(q).run(...params)}),all:()=>({results:raw.prepare(q).all(...params)})});
const db={prepare:bound,batch:async statements=>{
 raw.exec('BEGIN');try {for(const op of statements)op.run();raw.exec('COMMIT');}catch(e){raw.exec('ROLLBACK');throw e;}
}};
let clock='2026-12-13T03:00:00Z',calls=0;
class TestDate extends Date{
 constructor(...a){super(...(a.length?a:[clock]));}
 static now(){return Date.parse(clock);}
}
const box=vm.createContext({Date:TestDate,crypto,URL,URLSearchParams,TextEncoder,AbortSignal,Response,fetch:async()=>{
 calls++;
 return Response.json({feed:{country:'vn',id:'https://example.com/apps/top-free/100/apps.json',updated:'2026-12-12T04:00:00Z',results:[{id:'11111111',name:'Fixture'}]}});
}});
for(const n of ['catalog','sources','storage','coverage','imports','hunter','rivals','coverage-health'])
 vm.runInContext(read('backend/'+n+'.js'),box);
const scope={store:'ios',country:'VN',collection:'top_free',category:'all'},key='ios/VN',day='2026-12-13';
const call=(path,b={},reading=true,s=scope)=>box.coverageHealthApi(db,s,path,b,reading);
const board=()=>call('/coverage-health',{span:30});
const snap=(id,date,store='ios',cat='all')=>raw.prepare(`INSERT INTO trending_charts
 (id,store,country,collection,category,data_day,observed_at,source,depth,digest) VALUES(?,?,'VN','top_free',?,?,'2026-12-13T03:00:00Z','Fixture',1,?)`).run(id,store,cat,date,id);
snap('old','2026-09-14');snap('in90','2026-09-15');snap('d1','2026-12-10');snap('d2','2026-12-10');snap('iosgame','2026-12-11','ios','games');
let b=await board();
assert.equal(b.selected.days7,1);assert.equal(b.selected.days30,1);assert.equal(b.selected.days90,2);
assert.equal(b.firstPlanDay,null);assert.equal(b.selected.scheduled,0);assert.equal(b.selected.status,'overdue');
assert.equal(b.calendar.find(x=>x.day==='2026-12-09').state,'unknown');
const record=await call('/coverage-health-record',{},false);
assert.equal(record.items.length,74);await call('/coverage-health-record',{},false);
assert.equal(raw.prepare('SELECT COUNT(*) AS n FROM coverage_due_scopes').get().n,74);
raw.prepare('INSERT INTO coverage_plan_days VALUES(?,?)').run('2026-12-10','2026-12-10T02:00:00Z');
raw.prepare('INSERT INTO coverage_due_scopes VALUES(?,?,?,?,?,?)').run('2026-12-10',key,scope.store,scope.country,scope.collection,scope.category);
b=await board();assert.equal(b.selected.missing,1);assert.equal(b.selected.scheduled,2);assert.deepEqual([...b.unrecorded],['2026-12-12','2026-12-11']);
await assert.rejects(call('/coverage-health-retry',{day:'2026-12-12'},false),e=>e.status===422);
const run=(id,status,detail,stamp)=>raw.prepare('INSERT INTO source_runs VALUES(?,?,?,?,?,?)').run(id,key,stamp,stamp,status,detail);
run('blocked','error','Nguồn trả về HTTP 429.','2026-12-13T01:00:00Z');
b=await board();assert.equal(b.selected.retry,false);await assert.rejects(call('/coverage-health-retry',{day},false),e=>e.status===409);
raw.prepare("DELETE FROM source_runs WHERE id='blocked'").run();
run('temporary','error','HTTP 503','2026-12-13T02:59:00Z');
await assert.rejects(call('/coverage-health-retry',{day},false),e=>e.status===409);
clock='2026-12-13T03:20:00Z';
const older=await call('/coverage-health-retry',{day},false);
assert.equal(older.matched,false);assert.equal(older.day,'2026-12-12');
assert.equal((await board()).selected.status,'source_older');assert.equal(calls,1);
snap('new',day);const current=await call('/coverage-health-retry',{day},false);
assert.equal(current.cached,true);assert.equal(current.matched,true);assert.equal(calls,1);
b=await board();assert.equal(b.selected.missing,0);assert.equal(b.calendar[0].state,'observed');
const sg={...scope,country:'SG'};
await box.setScheduled(db,sg,false);
const disabled=await call('/coverage-health',{},true,sg);assert.equal(disabled.selected.active,false);assert.equal(disabled.selected.retry,false);
await assert.rejects(call('/coverage-health-retry',{day},false,sg),e=>e.status===409);
await assert.rejects(call('/coverage-health',{span:8}),e=>e.status===422);
console.log('Coverage passed: distinct source dates, exact scope, scheduler journal, unknown days, limits, retries and source-stamped stale responses.');
