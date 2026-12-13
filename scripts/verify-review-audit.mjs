import assert from 'node:assert/strict';
import worker from '../dist/server/index.js';
import {openDatabase} from './local.mjs';
const DB=openDatabase(':memory:'),day=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
const origin='https://taki.example',stamp=day+'T01:00:00Z';
async function post(path,body,status=200){
 const r=await worker.fetch(new Request(origin+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),{DB});
 const result=await r.json();assert.equal(r.status,status,JSON.stringify(result).slice(0,160));return result;
}
const query=(resource,body={})=>post('query',{resource,country:'VN',day,...body});
const add=(sql,...args)=>DB.prepare(sql).bind(...args).run();
await add('INSERT INTO trending_charts(id,store,country,category,collection,data_day,observed_at,source,depth,digest) VALUES(?,?,?,?,?,?,?,?,?,?)',
 'ref','ios','VN','all','top_paid',day,stamp,'Fixture',1,'ref');
await add('INSERT INTO trending_chart_entries(chart_id,rank,app_id,title,publisher) VALUES(?,?,?,?,?)','ref',1,'11111111','AnkiMobile Flashcards','Acme');
const text='Cập nhật app làm ảnh bị nhòe mờ.';
const mkScan=(id,time,reviewText)=>add('INSERT INTO review_scans VALUES(?,?,?,?,?,?)',id,'ios','VN','11111111',time,JSON.stringify([
 {id:'one',at:stamp,text:reviewText,stars:1,topic:'Đăng nhập'},
 {id:'two',at:stamp,text:'Flashcards work normally but fonts too small.',stars:2,topic:'Trải nghiệm'}
]));
await mkScan('s1',stamp,text);
const first=await query('review-audit',{idea:'cards'});
assert.equal(first.items.length,2);assert.equal(first.metrics.reviewed,0);assert.equal(first.archive.metrics.reviewed,0);
const q=first.items.find(q=>q.reviewId==='one');
assert.equal(q.storedTopic,'Đăng nhập');assert.equal(q.modelTopic,'Chất lượng hình ảnh');assert.equal(q.aligned,false);
const b={ref:q.ref,idea:'cards',scan:q.scan,reviewId:q.reviewId,country:'VN',day,revision:0,
 topic:'Trải nghiệm',relevant:true,reason:'Lỗi ảnh ảnh hưởng trực tiếp đến việc đọc lại thẻ.',reviewer:'Nhóm kiểm thử'};
await post('review-audit-save',{...b,reason:''},422);
await post('review-audit-save',{...b,country:'US'},409);
await post('review-audit-save',{...b,idea:'other'},409);
const [r1,r2]=await Promise.all([post('review-audit-save',b),post('review-audit-save',b)]);
assert.deepEqual(r1,r2);assert.equal(r1.revision,1);
const b2={...b,reviewId:'two',topic:'Trải nghiệm',relevant:false,reason:'Nhận xét chỉ nói cỡ chữ.'};
await post('review-audit-save',b2);
const page=await query('review-audit',{status:'reviewed'});
assert.equal(page.metrics.reviewed,2);assert.equal(page.metrics.topicAgrees,1);assert.equal(page.metrics.relevanceAgrees,0);
const validated=await query('validation');const card=validated.cards[0];
assert.equal(card.aligned,1);assert.equal(card.auditMetrics.confirmed,1);
const quotes=card.issues.flatMap(i=>i.quotes);
assert.equal(quotes.find(x=>x.reviewId==='two').aligned,false);assert.equal(quotes.find(x=>x.reviewId==='one').topic,'Trải nghiệm');
assert.equal((await query('validation-brief',{key:'cards'})).text.includes('Đội R&D đã duyệt 2/2'),true);
const print=await (await worker.fetch(new Request(origin+'/validation/VN/'+day+'/cards.html'),{DB})).text();
assert.ok(print.includes('R&D duyệt'));
await post('review-audit-save',{...b,topic:'Tính năng'},409);
await post('review-audit-save',{...b,topic:'Tính năng',revision:1});
assert.equal((await query('review-audit')).archive.rows.length,3);
const saved=await DB.prepare('SELECT result_json FROM review_scans WHERE id=?').bind('s1').first();
assert.equal(JSON.parse(saved.result_json)[0].topic,'Đăng nhập');
await mkScan('s2',day+'T02:00:00Z','Nội dung mới từ cửa hàng');
const changed=await query('review-audit');
assert.equal(changed.items.find(r=>r.reviewId==='one').audit,undefined);
assert.equal(changed.metrics.reviewed,1);assert.equal(changed.archive.metrics.reviewed,2);
await post('review-audit-save',{...b,revision:2},409);
const us=await query('review-audit',{country:'US'});assert.equal(us.items.length,0);assert.equal(us.archive.metrics.reviewed,0);
console.log('Passed review audit, immutable source, independent relevance and topic accuracy, concurrent retries, scoped revisions, edited reviews and corrected briefs.');
