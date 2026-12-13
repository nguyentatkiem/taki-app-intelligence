import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {openDatabase} from './local.mjs';
const DB=openDatabase(':memory:'),day='2026-05-10',prior='2026-05-09';
const run=async(resource,fields={},write=false,status=200)=>{
 const body={country:'VN',day,...fields};
 const res=await worker.fetch(new Request('http://localhost/api/'+(write?resource:'query'),{method:'POST',
  headers:{'Content-Type':'application/json'},body:JSON.stringify(write?body:{resource,...body})}),{DB});
 const value=await res.json();assert.equal(res.status,status,JSON.stringify(value));return value;
};
const add=async(statement,...p)=>DB.prepare(statement).bind(...p).run();
const ios='123456',android='com.demo.taki',other='com.example.other';
async function chart(id,store,country,apps,stamp='10',date=day){
 await add('INSERT INTO trending_charts(id,store,country,source,data_day,observed_at,depth,digest) VALUES(?,?,?,?,?,?,?,?)',id,store,country,'fixture',date,date+'T'+stamp+':00:00Z',apps.length,id);
 for(const [i,[app,title]] of apps.entries())await add('INSERT INTO trending_chart_entries(chart_id,rank,app_id,title,publisher) VALUES(?,?,?,?,?)',id,i+1,app,title,'Studio');
}
await chart('apple','ios','VN',[[ios,'TAKI Photo'],['123457','Apple only']]);
await chart('old-revision','android','VN',[[android,'Old']], '06');
await chart('play','android','VN',[[other,'Unrelated'],[android,'Taki Photo']]);
await chart('playonly','android','US',[[android,'Taki Photo']]);
const src={iosId:ios,androidId:android,basis:'Both stores reference the same product site.',name:'TAKI Photo',confirmed:true,requestId:crypto.randomUUID()};
let b=await run('products');assert.equal(b.counts.listings,4);assert.equal(b.counts.groups,4);assert.equal(b.counts.unmatched,4);assert.equal(b.suggestions.length,1);
await run('product-confirm',{...src,confirmed:false},true,422);
const link=await run('product-confirm',src,true);
assert.equal((await run('product-confirm',src,true)).id,link.id);
await run('product-confirm',{...src,androidId:other,requestId:crypto.randomUUID()},true,409);
await run('product-confirm',{...src,iosId:'123459',requestId:crypto.randomUUID()},true,409);
b=await run('products');assert.deepEqual(b.counts,{listings:4,confirmedInBoth:1,confirmedInOne:0,unmatched:2,groups:3});assert.equal(b.suggestions.length,0);
const us=await run('products',{country:'US'});assert.deepEqual(us.counts,{listings:1,confirmedInBoth:0,confirmedInOne:1,unmatched:0,groups:1});
const profile=(price,title)=>JSON.stringify({title,price,assets:[],releases:[]});
for(const [date,price] of [[prior,'5.000đ'],[day,'Miễn phí']])
 await add('INSERT INTO rival_snapshots VALUES(?,?,?,?,?,?,?,?)',date,'ios','VN',ios,date,date+'T09:00:00Z','direct',profile(price,'TAKI Photo'));
await add('INSERT INTO review_scans VALUES(?,?,?,?,?,?)','rev','android','VN',android,day+'T09:00:00Z',JSON.stringify([{id:'r',text:'Lỗi ảnh',stars:1,topic:'Chưa rõ'}]));
let c=await run('product-compare',{linkId:link.id,secondCountry:'US'});assert.equal(c.rows.length,4);
assert.equal(c.rows[0].rank,1);assert.equal(c.rows[0].listing.price,'Miễn phí');
assert.equal(c.rows[0].updates[0].changes[0].label,'Giá tải');
assert.equal(c.rows[1].rank,2);assert.equal(c.rows[1].reviews.low,1);
assert.equal(c.rows[2].chart,null);assert.equal(c.rows[2].listing,null);assert.equal(c.rows[3].rank,1);assert.equal(c.rows[3].reviews,null);
c=await run('product-compare',{linkId:link.id,day:prior});
assert.equal(c.rows[0].listing.price,'5.000đ');assert.equal(c.rows[0].rank,null);assert.equal(c.rows[1].reviews,null);
await run('product-revoke',{linkId:link.id,confirmed:true},true);
await run('product-revoke',{linkId:link.id,confirmed:true},true);
await run('product-confirm',src,true,409);
await run('product-compare',{linkId:link.id},false,404);
assert.equal((await run('products')).counts.groups,4);
const second=await run('product-confirm',{...src,androidId:other,requestId:crypto.randomUUID()},true);
assert.notEqual(second.id,link.id);
console.log('Passed explicit product linking, conflict and retry handling, scoped competitor deduplication, dated per-store comparisons, missing sources and reversible links.');
