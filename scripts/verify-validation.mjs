import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {openDatabase} from './local.mjs';
const db=openDatabase(':memory:'),origin='https://taki.example',day=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
const shift=n=>new Date(Date.parse(day)+86400000*n).toISOString().slice(0,10);
const ago=shift(-1),stamp=(d,h='01')=>d+'T'+h+':00:00Z';
async function read(route,body,status=200){
 const res=await worker.fetch(new Request(origin+'/api/'+route,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),{DB:db});
 const data=await res.json();assert.equal(res.status,status,data.error);return data;
}
const board=(body={})=>read('query',{resource:'validation',day,...body});
assert.equal((await board()).counts.ideas,0);
const add=(q,...args)=>db.prepare(q).bind(...args).run();
async function chart(store,entries){
 const id='chart_'+store;
 await add('INSERT INTO trending_charts(id,store,country,category,collection,data_day,observed_at,source,depth,digest) VALUES(?,?,?,?,?,?,?,?,?,?)',id,store,'VN','all','top_paid',day,stamp(day),'Store fixture',entries.length,id);
 for(const [i,[app,name,pub]] of entries.entries())await add('INSERT INTO trending_chart_entries(chart_id,rank,app_id,title,publisher) VALUES(?,?,?,?,?)',id,i+1,app,name,pub);
}
await chart('ios',[['11111111','AnkiMobile Flashcards','First Ltd'],['22222222','Anki Pro Flashcards','Second Inc'],['33333333','Material Widgets','Widgets'],['44444444','ChatGPT','Acme']]);
await chart('android',[['com.first.cards','AnkiMobile Flashcards','First LLC']]);
const review=(id,text,stars=1,at=stamp(ago))=>({id,text,stars,at,topic:'Tính năng'});
async function sample(scan,store,id,rows,at=stamp(day)){
 await add('INSERT INTO review_scans VALUES(?,?,?,?,?,?)',scan,store,'VN',id,at,JSON.stringify(rows));
}
await sample('old','ios','11111111',[review('old','flashcards')],stamp(ago));
await sample('new','ios','11111111',[review('one','Flashcards will not sync <script>'),review('one','Flashcards duplicate'),review('two','Flashcards are fine',5),
 review('three','Missing flashcards',1,stamp(shift(-190))),review('four','Slow after update'),review('five','Flashcards',2,'invalid')]);
await sample('other','ios','22222222',[review('one','Ôn lại thẻ thường bị lỗi')]);
await sample('cross','android','com.first.cards',[review('one','Cannot use flashcards offline')]);
await sample('future','ios','11111111',[review('future','Flashcards')],stamp(shift(1)));
async function price(id,d,hr,price,ads){
 await add('INSERT INTO rival_snapshots VALUES(?,?,?,?,?,?,?,?)',id,'ios','VN','11111111',d,stamp(d,hr),'direct',JSON.stringify({price,ads,subscriptionMention:false}));
}
await price('p1',ago,'02','20 VND',null);await price('p2',day,'01','19 VND',null);await price('p3',day,'02','21 VND','Có quảng cáo');
const b=await board(),c=b.cards.find(c=>c.key==='cards');
assert.equal(b.counts.ideas,3);assert.equal(c.sample,5);assert.equal(c.low,4);assert.equal(c.aligned,3);assert.equal(c.publishers,2);assert.equal(c.excluded,2);
assert.equal(c.issues[0].products,3);assert.equal(c.issues[0].productCoverage.unmatched,3);assert.equal(c.issues[0].apps,3);assert.equal(c.evidenceScore,49);
assert.equal(b.picks[0].key,'cards');assert.equal(new Set(b.batch.map(x=>x.ref+'|'+x.kind)).size,b.batch.length);
assert.deepEqual(new Set(b.batch.filter(x=>x.kind==='profile').slice(0,2).map(x=>x.store)),new Set(['ios','android']));
const app=c.apps.find(a=>a.id==='11111111');assert.equal(app.scan,'new');assert.equal(app.trend.current.id,'p3');assert.equal(app.trend.prior.id,'p1');
assert.deepEqual(app.trend.changes.map(x=>x.kind),['changed','new']);
assert.equal((await board({country:'US'})).cards.length,0);
assert.equal((await board({day:ago})).counts.samples,0);
const brief=await read('query',{resource:'validation-brief',day,key:'cards'});assert.ok(brief.text.includes('5 nhận xét'));
await read('query',{resource:'validation-brief',day,key:'bad'},404);
const html=await (await worker.fetch(new Request(origin+'/validation/VN/'+day+'/week.html'),{DB:db})).text();
assert.ok(html.includes('Nhận xét one'));assert.ok(!html.includes('<script>'));assert.ok(html.includes('break-after:page'));
const args={store:'ios',country:'VN',day,appId:'11111111',kind:'profile',chartId:'chart_ios'};
await read('validation-refresh',{...args,kind:'?',},422);await read('validation-refresh',{...args,store:'android',appId:'com.first.cards'},422);
await read('validation-refresh',{...args,day:ago},409);
const done=await read('validation-refresh',args);assert.equal(done.status,'done');assert.equal(done.sourceId,'p3');assert.deepEqual(done,await read('validation-refresh',args));
const reviewArgs={...args,appId:'33333333',kind:'reviews'};
const savedFetch=globalThis.fetch;let calls=0;
globalThis.fetch=async()=>{calls++;return new Response('denied',{status:403});};
const [r1,r2]=await Promise.all([read('validation-refresh',reviewArgs),read('validation-refresh',reviewArgs)]);
assert.ok([r1.status,r2.status].includes('failed'));assert.equal(calls,1);
assert.equal((await read('validation-refresh',reviewArgs)).status,'failed');assert.equal(calls,1);
globalThis.fetch=savedFetch;
const after=await board();assert.ok(after.queue.some(x=>x.appId==='33333333'&&x.state==='failed'&&!x.available));
console.log('Passed validation briefs, independent publishers, sample isolation, two-day price changes, bounded jobs and idempotent refresh.');
