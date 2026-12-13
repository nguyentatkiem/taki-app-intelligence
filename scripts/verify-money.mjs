import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {openDatabase} from './local.mjs';
const DB=openDatabase(':memory:');
const base='https://money.example';
async function request(endpoint,body,status=200,extra={}){
 const res=await worker.fetch(new Request(base+'/api/'+endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),{DB,...extra});
 const value=await res.json();assert.equal(res.status,status,JSON.stringify(value).slice(0,250));return value;
}
const query=(data,status=200)=>request('query',{resource:'money',...data},status);
const day='2026-02-04';
let serial=0;
async function seed({date=day,country='VN',store='ios',category='all',type='top_paid',revision=0},names){
 const chart='chart-'+(++serial);
 await DB.prepare('INSERT INTO trending_charts(id,store,country,category,collection,data_day,source,observed_at,depth,verified_depth,digest) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
 .bind(chart,store,country,category,type,date,'Store source',date+'T03:0'+revision+':00Z',Math.min(100,names.length),names.length,chart).run();
 const insert=DB.prepare('INSERT INTO trending_chart_entries(chart_id,rank,app_id,title) VALUES(?,?,?,?)');
 await DB.batch(names.map(([id,title],i)=>insert.bind(chart,i+1,id,title)));
 return chart;
}
async function profile(date,price,sub=false){
 const profile=JSON.stringify({price,subscriptionMention:sub,ads:null,iap:'Niêm yết mua trong app'});
 await DB.prepare('INSERT INTO rival_snapshots(id,store,country,app_id,data_day,observed_at,origin,profile) VALUES(?,?,?,?,?,?,?,?)')
 .bind('s-'+date,'ios','VN','11111111',date,date+'T04:00:00Z','direct',profile).run();
}
assert.equal((await query({day})).counts.positions,0);
await query({day:'2026-02-30'},422);
await request('money-plan',{day,mode:'rules'},409);
const main=['11111111','AnkiMobile Flashcards'],g=['22222222','Tile Match'],other=['33333333','Unmatched title'];
await seed({date:'2026-01-31'},[main]);
await seed({date:'2026-02-01'},[g,main]);
await seed({date:'2026-02-02'},[['44444444','Digital Planner']]);
await seed({date:'2026-02-03'},[main]);
await seed({},[other]);
const current=await seed({revision:1},[main,other]);
await seed({type:'top_grossing'},[g,main]);
await seed({type:'top_grossing',category:'games'},[g]);
await seed({country:'US'},[['55555555','Foreign App']]);
await seed({type:'top_free'},[['66666666','Free only']]);
await seed({store:'android'},[main]);
await seed({date:'2026-02-05'},[main]);
await profile('2026-02-01','25.000 VND');
await profile('2026-02-05','209.000 VND',true);
const board=await query({day}),a=board.records.find(x=>x.ref==='ios|11111111');
assert.equal(board.day,day);assert.equal(board.counts.apps,4);assert.equal(board.counts.positions,6);
assert.equal(board.charts.length,4);assert.equal(board.counts.dual,1);assert.equal(board.counts.profiles,1);
assert.equal(a.signals[0].chart,current);assert.equal(a.paid,1);assert.equal(a.gross,2);assert.equal(a.days,3);
assert.deepEqual(a.factors,[45,15,6,25]);assert.equal(a.score,91);assert.equal(a.profile.price,'25.000 VND');
assert.equal(a.profile.subscription,null);assert.equal(board.top[0],a.ref);
assert.equal(board.records.find(x=>x.ref==='android|11111111').profile,null);
assert.deepEqual(board.monthDays,['2026-02-01','2026-02-02','2026-02-03',day]);
assert.equal(board.themes.find(x=>x.key==='noteshelf').refs[0].bestDay,'2026-02-02');
assert.equal(board.themes.find(x=>x.key==='cards').count,2);assert.equal(board.portfolio[0],'cards');
assert.equal(board.top.length,3);assert.equal(new Set(board.portfolio).size,3);
assert.equal((await query({country:'US',day})).top.length,0);
assert.equal((await query({day:'2026-02-05'})).records[0].profile.subscription,true);
const sparse=await query({day:'2026-02-06'});assert.equal(sparse.counts.apps,0);assert.ok(sparse.themes.length);
const plan=await request('money-plan',{day,mode:'rules'});assert.deepEqual(plan.items.map(x=>x.key),board.portfolio);
await request('money-plan',{day,mode:'typo'},422);await request('money-plan',{day,mode:'llm'},409);
const original=globalThis.fetch;
for(const provider of ['openai','ollama']){
 const env=provider==='openai'?{OPENAI_API_KEY:'fixture'}:{OLLAMA_URL:'http://localhost:11434'};
 for(const [choices,status] of [[[{'key':'cards','angle':'price'}],200],[[{key:'unknown',angle:'price'}],502],[[{key:'cards',angle:'anything'}],502],[[{key:'cards',angle:'price'},{key:'cards',angle:'price'}],502]]){
  globalThis.fetch=async(url,init)=>{
   assert.ok(JSON.parse(init.body).messages[1].content.includes('cards'));
   const content=JSON.stringify({choices});
   return Response.json(provider==='openai'?{choices:[{message:{content}}]}:{message:{content}});
  };
  const r=await request('money-plan',{day,mode:'llm'},status,env);
  if(status===200)assert.equal(r.items[0].theme.key,'cards');
 }
}
globalThis.fetch=original;
const getZip=async(path,status)=>{const res=await worker.fetch(new Request(base+path),{DB});assert.equal(res.status,status);return res;};
const zip=await getZip('/money/VN/'+day+'.zip?rate=123456',200);
assert.equal(zip.headers.get('Content-Type'),'application/zip');
assert.ok((await zip.arrayBuffer()).byteLength>1000);
await getZip('/money/VN/'+day+'.zip?rate=abc',422);
await getZip('/money/JP/'+day+'.zip',404);
const lots=Array.from({length:102},(_,i)=>[String(90000000+i),'Aesthetic Camera '+i]);
await seed({date:'2026-02-07'},lots);
await seed({date:'2026-02-07',store:'android'},lots);
const capped=await query({day:'2026-02-07'});
assert.equal(capped.counts.positions,200);assert.equal(capped.top.length,100);
assert.equal(new Set(capped.top).size,100);
console.log('Passed Money Radar monthly cutoffs, revisions, scoring, costs, ZIP, shortlist and both AI adapters.');
