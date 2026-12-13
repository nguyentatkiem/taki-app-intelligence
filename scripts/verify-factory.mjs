import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import worker,{sourceLabel,cleanRows} from '../dist/server/index.js';
import {openDatabase} from './local.mjs';
import {exportDay,mergeDay,snapshot,installDatabase,workstation} from './workstation.mjs';

const folder=mkdtempSync(join(tmpdir(),'taki-factory-'));
const day=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
const ago=n=>new Date(Date.parse(day)-n*86400000).toISOString().slice(0,10);
const file=join(folder,'seed.sqlite');
const env={DB:openDatabase(file)};
const db=new DatabaseSync(file);
const base={store:'ios',country:'VN',day};
const original=globalThis.fetch;
async function invoke(path,body={},expected=200) {
 const request=new Request('https://local.test/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...base,...body})});
 const response=await worker.fetch(request,env);
 const result=await response.json();
 assert.equal(response.status,expected,JSON.stringify(result).slice(0,450));
 return result;
}
function fixture(date,store,rank,source=sourceLabel({store,country:'VN'})){
 const data=cleanRows(store,Array.from({length:100},(_,n)=>{
  const focus=n+1===rank;
  const id=focus?'123456':String(321001+n);
  return {id:store==='ios'?id:'com.example.app'+id,name:focus?'Photo editor':'General '+(n+1),publisher:'Publisher '+(n+1)%4,released:focus?ago(5):null};
 }));
 const digest=createHash('sha256').update(JSON.stringify([store+'/VN',data])).digest('hex');
 const id=store+'_VN_'+date+'_'+digest.slice(0,24);
 db.prepare('INSERT INTO trending_charts(id,store,country,category,collection,data_day,observed_at,depth,verified_depth,digest,source) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
 .run(id,store,'VN','all','top_free',date,date+'T00:00:00+07:00',100,100,digest,source);
 const add=db.prepare('INSERT INTO trending_chart_entries(chart_id,rank,app_id,title,publisher,released) VALUES(?,?,?,?,?,?)');
 for(const r of data)add.run(id,r.rank,r.id,r.name,r.publisher,r.released);
}
try{
 fixture(day,'ios',1);
 fixture(day,'android',2);
 fixture(ago(1),'ios',23);
 fixture(ago(7),'ios',41,'different');
 // A scan at 17:00 UTC belongs to tomorrow in Vietnam.
 const before=ago(1)+'T16:59:59.999Z',after=ago(1)+'T17:00:00.000Z';
 for(const [id,stamp] of [['before',before],['after',after]]){
  db.prepare('INSERT INTO review_scans VALUES(?,?,?,?,?,?)').run(id,'ios','VN','123456',stamp,'[]');
  db.prepare('INSERT INTO keyword_scans VALUES(?,?,?,?,?,?,?)').run(id,'ios','VN','photo','photo',stamp,'[]');
 }
 const past={day:ago(1),appId:'123456'};
 assert.equal((await invoke('query',{...past,resource:'reviews'})).scan.id,'before');
 assert.equal((await invoke('query',{...past,resource:'keyword',term:'photo'})).scan.id,'before');
 assert.equal((await invoke('query',{...past,resource:'market'})).keywords[0].scanned_at,before);
 assert.equal((await invoke('query',{...past,resource:'countries'})).items.find(r=>r.country==='VN').latest.data_day,ago(1));
 assert.equal((await invoke('query',{...past,resource:'reviews',day:ago(3)})).scan,null);
 assert.equal((await invoke('query',{resource:'keyword',term:'photo'})).scan.id,'after');
 await invoke('query',{resource:'market',day:'2026-02-30'},422);
 const board=await invoke('query',{resource:'factory'});
 assert.equal(board.radar.rising,1);
 assert.equal(board.radar.dated,2);
 assert.equal(board.radar.newReleases,2);
 assert.equal(board.radar.apps.find(a=>a.id==='123456').week,null);
 assert.equal(board.ideas[0].key,'photo');
 assert.equal(board.ideas[0].rare,true);
 const report=await invoke('factory-save');
 assert.equal(report.id,(await invoke('factory-save')).id);
 await invoke('query',{resource:'factory-report',id:report.id,country:'US'},404);
 const empty=await invoke('factory-forecast',{appId:'123456'});
 assert.equal(empty.downloads.daily,null);
 const anchors=Array.from({length:7},(_,i)=>({appId:String(i+700000),rank:2,downloads:100+i,revenue:1000+i}));
 const options={appId:'123456',anchors,source:'test',save:true};
 const forecast=await invoke('factory-forecast',options);
 assert.equal(forecast.downloads.daily.point,206);
 assert.equal(forecast.days,2);
 assert.ok(forecast.revenue.month.interval.coverage>=.95);
 assert.equal((await invoke('factory-forecast',options)).id,forecast.id);
 await invoke('factory-forecast',{...options,anchors:[anchors[0],anchors[0]]},422);
 await invoke('factory-forecast',{...options,anchors:[{...anchors[0],appId:options.appId}]},422);
 const repos=await invoke('query',{resource:'factory-repos',key:'photo'});
 assert.ok(repos.rows.some(r=>r.status==='candidate'));
 const config={key:'photo',platform:'mobile',repositories:[repos.rows.find(r=>r.status==='candidate').name]};
 const project=await invoke('factory-project',config);
 assert.equal(project.id,(await invoke('factory-project',config)).id);
 assert.equal(project.files,16);
 const zip=await worker.fetch(new Request('https://local.test/factory/'+project.id+'.zip'),env);
 assert.equal(zip.status,200);
 assert.ok(Buffer.from(await zip.arrayBuffer()).includes('14_codex.md'));
 globalThis.fetch=async url=>{
  assert.ok(String(url).startsWith('https://api.github.com/search/repositories?'));
  return Response.json({items:[{full_name:'example/test',license:null,pushed_at:day,stargazers_count:99}]});
 };
 const live=await invoke('factory-search',{key:'photo'});
 assert.equal(live.rows[0].status,'unknown');
 await invoke('factory-project',{...config,repositories:['example/test']},409);
 env.OLLAMA_URL='http://127.0.0.1:11434';
 globalThis.fetch=async()=>Response.json({message:{content:'{"choices":[{"key":"fake","test":"price"}]}'}});
 assert.ok((await invoke('factory-save',{agent:true})).warning);
 globalThis.fetch=async()=>Response.json({message:{content:'{"choices":[{"key":"photo","test":"price"}]}'}});
 const ai=await invoke('factory-save',{agent:true});
 assert.equal(ai.warning,'');assert.equal(ai.items.length,1);
 env.TAKI_TELEGRAM_TOKEN='123:test';env.TAKI_TELEGRAM_CHAT_ID='10000';
 let sent=0;
 globalThis.fetch=async()=>{sent++;return Response.json({ok:true});};
 await invoke('factory-send',{id:report.id});
 await invoke('factory-send',{id:ai.id},409);
 assert.equal(sent,1);
 const bundle=exportDay(db,day);
 const target=join(folder,'other.sqlite');
 openDatabase(target).close();
 const sync=new DatabaseSync(target);
 const broken=structuredClone(bundle);
 broken.charts.at(-1).rows[0].rank=23;
 broken.checksum=createHash('sha256').update(JSON.stringify(broken.charts)).digest('hex');
 assert.throws(()=>mergeDay(sync,broken));
 assert.equal(sync.prepare('SELECT count(*) n FROM trending_charts').get().n,0);
 const changed=structuredClone(bundle);
 changed.charts.at(-1).rows[0].title='Changed after capture';
 changed.checksum=createHash('sha256').update(JSON.stringify(changed.charts)).digest('hex');
 assert.throws(()=>mergeDay(sync,changed),/không khớp mã dữ liệu gốc/);
 assert.equal(sync.prepare('SELECT count(*) n FROM trending_charts').get().n,0);
 assert.equal(mergeDay(sync,bundle).added,2);
 assert.throws(()=>mergeDay(sync,changed));
 assert.equal(mergeDay(sync,bundle).skipped,2);
 sync.close();
 // Fetching an older revision later must never change the leader or the forecast.
 const iosId=db.prepare("SELECT id FROM trending_charts WHERE store='ios' AND data_day=?").get(day).id;
 db.prepare("UPDATE trending_charts SET source_updated=? WHERE id=?").run(day+'T01:00:00.000Z',iosId);
 fixture(day,'ios',19);
 db.prepare("UPDATE trending_charts SET source_updated=?,observed_at=? WHERE store='ios' AND data_day=? AND id<>?")
   .run(day+'T00:00:00.000Z',day+'T02:00:00.000Z',day,iosId);
 assert.equal((await invoke('query',{resource:'market'})).chart.id,iosId);
 assert.equal((await invoke('query',{resource:'history',appId:'123456'})).rows[0].rank,1);
 assert.equal((await invoke('query',{resource:'factory'})).radar.apps.find(a=>a.id==='123456').rank,1);
 assert.equal((await invoke('factory-forecast',{appId:'123456'})).latest.rank,1);
 assert.equal(exportDay(db,day).charts.find(c=>c.head.store==='ios').head.id,iosId);
 const earlier=join(folder,'1.9'),next=join(folder,'3.0');
 mkdirSync(earlier);mkdirSync(next);
 const oldfile=join(earlier,'taki.sqlite');
 const old=new DatabaseSync(oldfile);
 old.exec('PRAGMA journal_mode=WAL');
 for(const name of ['0000_market','0001_coverage','0002_frequency','0003_hunter','0004_niches','0005_rivals','0006_builder','0007_business']){
  old.exec(readFileSync(new URL('../drizzle/'+name+'.sql',import.meta.url),'utf8'));
 }
 old.exec("INSERT INTO watches VALUES('ios','VN','123456','Photo',3)");
 const upgraded=join(next,'taki.sqlite');
 assert.equal(await installDatabase(next,upgraded,file),'1.9');
 assert.equal(await installDatabase(next,upgraded,file),'');
 const check=new DatabaseSync(upgraded);
 assert.equal(check.prepare('SELECT threshold FROM watches').get().threshold,3);
 assert.equal(check.prepare('SELECT count(*) n FROM factory_projects').get().n,1);
 assert.equal(old.prepare('SELECT count(*) n FROM trending_charts').get().n,0);
 await snapshot(upgraded,join(next,'copy.sqlite'));
 check.close();old.close();
 const calls=[];
 const stub={fetch:async req=>{
  const job=await req.json();
  if(job.resource==='aso-plan')return Response.json({sourceLimits:[],jobs:[]});
  if(job.resource==='coverage-health')return Response.json({rows:[]});
  if(job.resource==='validation')return Response.json({batch:[{kind:'reviews',store:'ios'},{kind:'profile',store:'ios'}]});
  if(req.url.endsWith('/validation-refresh')){
    calls.push(job);
    return Response.json({status:'failed',detail:'Nguồn trả về HTTP 429.'});
  }
  return Response.json({items:[],id:'edition'});
 }};
 const job=workstation(target,{},stub);
 let status;
 const response={writeHead(){},end(data){status=JSON.parse(data)}};
 await job.handle('/local/run',Buffer.from('{}'),response);
 for(let i=0;status.progress&&i<80;i++){
  await new Promise(resolve=>setTimeout(resolve,75));
  await job.handle('/local/status',Buffer.from('{}'),response);
 }
 assert.equal(calls.length,1);
 assert.equal(status.history[0].errors.length,1);
 assert.equal(status.history[0].reviews,0);
 assert.ok(Date.parse(status.cooldown.ios)>Date.now());

 console.log('Passed V2.6–3.0 migration with WAL, sync rollback, backup, rank scopes, calibration, repository checks, AI fallback, delivery deduplication and project archives.');
}finally{
 globalThis.fetch=original;
 db.close();env.DB.close();
 rmSync(folder,{recursive:true,force:true});
}
