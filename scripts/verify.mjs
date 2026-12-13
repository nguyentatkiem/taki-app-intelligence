import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker from '../dist/server/index.js';
import {openDatabase} from './local.mjs';

const env={DB:openDatabase(':memory:')};
const api=async(path,body,post=false)=>{
 const request=new Request('https://app.example/api/'+path+(post?'':'?'+new URLSearchParams(body)),{method:post?'POST':'GET',...(post?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 const response=await worker.fetch(request,env);return [response.status,await response.json()];
};
const scope={store:'ios',country:'VN'};
const run=async(path,body,post=false)=>{const [status,result]=await api(path,{...scope,...body},post);assert.equal(status,200,JSON.stringify(result));return result;};
assert.equal((await run('market',{})).chart,null);
const rows=[{id:'11111111',name:'A',artistName:'One'},{id:'22222222',name:'B',artistName:'Two'}];
let hit=0;
const stamp=new Date().toISOString();
globalThis.fetch=async url=>{
 hit++;
 if(String(url).includes('/search?'))return Response.json({results:[{trackId:22222222,trackName:'B'}]});
 if(String(url).includes('/customerreviews/'))return Response.json({feed:{id:{label:'test'},entry:[{id:{label:'review1'},'im:rating':{label:'1'},content:{label:'quảng cáo che màn hình'},updated:{label:stamp}}]}});
 return Response.json({feed:{country:'vn',id:'https://example.com/apps/top-free/50/apps.json',updated:stamp,results:rows}});
};
const first=await run('collect',{},true);await run('collect',{},true);assert.equal(hit,1);
const m=await run('market',{});assert.equal(m.prior,null);assert.equal(m.rows[0].delta,null);
const yesterday=new Date(Date.parse(m.chart.data_day+'T12:00:00Z')-86400000).toISOString().slice(0,10);
await env.DB.prepare('INSERT INTO trending_charts(id,store,country,data_day,observed_at,source,depth,digest) VALUES(?,?,?,?,?,?,?,?)').bind('previous','ios','VN',yesterday,stamp,'Apple Marketing Tools RSS',2,'prev').run();
for(const [i,a] of [...rows].reverse().entries())await env.DB.prepare('INSERT INTO trending_chart_entries(chart_id,rank,app_id,title) VALUES(?,?,?,?)').bind('previous',i+1,a.id,a.name).run();
assert.deepEqual((await run('market',{})).rows.map(a=>a.delta),[1,-1]);
assert.equal((await run('market',{country:'JP'})).rows.length,0);
assert.equal((await run('history',{appId:rows[0].id})).rows.length,2);
const watch={chartId:first.id,appId:rows[0].id,threshold:1,enabled:true};await run('watch',watch,true);await run('watch',watch,true);assert.equal((await run('market',{})).watches.length,1);
const task={...watch,title:'Review',hypothesis:'Test onboarding',owner:'R&D',due:'2026-12-20',measure:'7/10 pass',stop_rule:'3/10 pass',status:'testing'};
const saved=await run('opportunity',task,true);await run('opportunity',{...task,...saved,revision:1,status:'closed',conclusion:'Done'},true);
assert.equal((await api('opportunity',{...scope,...task,...saved,revision:1},true))[0],409);
assert.equal((await run('keyword',{term:'game',appId:rows[1].id},true)).rank,1);
assert.equal((await run('keyword',{term:'game',appId:rows[0].id})).rank,null);
const reviewed=await run('reviews',watch,true);assert.equal(reviewed.scan.rows[0].topic,'Quảng cáo');
const rep=await run('report',{mode:'rules'},true);assert.equal(rep.focus[0].delta,1);assert.equal((await run('report',{mode:'rules'},true)).id,rep.id);
assert.equal((await api('report',{...scope,mode:'llm'},true))[0],409);
assert.equal((await api('collect',{store:'arbitrary',country:'VN'},true))[0],400);
assert.equal((await worker.fetch(new Request('https://app.example/api/collect',{method:'POST',headers:{Origin:'https://different.example','Content-Type':'application/json'},body:'{}'}),env)).status,403);
for(const route of ['/','/demo','/live.js','/live.css'])assert.equal((await worker.fetch(new Request('https://app.example'+route),env)).status,200);
console.log('Passed storage, date boundaries, scope, movement, idempotency, optimistic locking, ASO, reviews, reports and assets.');


const lookup=(resource,body={})=>run('query',{resource,...body},true);
assert.equal((await lookup('market')).rows.length,2);
assert.equal((await lookup('market',{category:'games'})).rows.length,0);
assert.equal((await lookup('market',{collection:'top_paid'})).rows.length,0);
assert.equal((await lookup('market',{store:'android'})).rows.length,0);
assert.equal((await lookup('plan')).items.length,74);
await run('schedule',{enabled:false},true);
assert.equal((await lookup('plan')).items.length,73);
await run('schedule',{enabled:true},true);
const coverage=await lookup('countries');
assert.equal(coverage.items.length,32);
assert.equal(coverage.scheduled,true);
assert.equal((await run('assistant',{question:'App nào tăng nhanh nhất?'},true)).items[0].delta,1);
assert.equal((await run('assistant',{question:'Ý kiến',intent:'review',appId:rows[0].id},true)).reviewRef,reviewed.scan.id);
assert.equal((await run('assistant',{question:'Doanh thu bao nhiêu tiền?'},true)).items.length,0);
assert.equal((await api('query',{resource:'daily'},true))[0],400);
assert.equal((await api('query',{resource:'market',category:'bad'},true))[0],400);
assert.equal((await api('batch',{items:[]},true))[0],400);
const demoPlayRows=Array.from({length:200},(_,i)=>[[['vn.example.a'+i],null,null,'Name'+i]]);
const block=[];block[0]=[null,[[]]];block[0][1][0][28]=[demoPlayRows];
globalThis.fetch=async()=>new Response(JSON.stringify([['wrb.fr','vyAe2',JSON.stringify(block)]]));
await run('collect',{store:'android',category:'games',collection:'top_paid'},true);
const androidResult=await lookup('market',{store:'android',category:'games',collection:'top_paid'});
assert.equal(androidResult.chart.depth,200);assert.equal(androidResult.rows[199].rank,200);
assert.equal((await lookup('history',{store:'android',category:'games',collection:'top_paid',appId:'vn.example.a199'})).rows[0].depth,200);
assert.equal((await lookup('market',{store:'android'})).chart,null);
console.log('Passed JSON read-only API, 32 markets, collection/category separation, schedule, assistant citations and 200 ranks.');


const feed={id:{label:'https://itunes.apple.com/vn/rss/toppaidapplications/limit=100/genre=6014/json'},
 updated:{label:new Date().toISOString()},
 entry:[{'im:name':{label:'Test game'},id:{attributes:{'im:id':'33333333'}}}]};
const imported={category:'games',collection:'top_paid',feed};
const upload=await run('import-feed',imported,true);
assert.equal(upload.matched,true);
assert.equal((await run('collect',{category:'games',collection:'top_paid'},true)).cached,true);
assert.equal((await lookup('market',{category:'games',collection:'top_paid'})).chart.ingestion,'apple_file');
assert.equal((await api('import-feed',{...scope,...imported,category:'tools'},true))[0],422);
assert.equal((await api('schedule',{...scope,intervalDays:5,enabled:true},true))[0],422);
await run('schedule',{intervalDays:7,enabled:true},true);
assert.equal((await lookup('plan')).items.length,73);
assert.equal((await lookup('countries')).intervalDays,7);
console.log('Passed Apple file source checks, duplicate-run cache and frequency controls.');

// End-to-end tests for opportunity analysis, frozen specs and historical boundaries.
const initial=await lookup('hunter');
assert.equal(initial.items.length,2);
assert.equal(initial.items[0].metrics.pain,null);
assert.equal(initial.items[0].metrics.velocity,null);
assert.equal(initial.digest.eligible,0);
const partial=await lookup('hunter',{store:'android',collection:'top_paid',category:'games'});
assert.equal(partial.digest.comparable,0);
assert.equal(partial.digest.eligible,0);
assert.equal(partial.items.length,200);
assert.ok(partial.items.every(a=>a.score<=a.coverage&&a.coverage<=100&&!a.signal));
const fscope={country:'TH',store:'ios',category:'puzzle',collection:'top_free'};
const baseDay=m.chart.data_day;
const dayAgo=n=>new Date(Date.parse(baseDay)-86400000*n).toISOString().slice(0,10);
const code=n=>String(8800000+n);
const ids=Array.from({length:60},(_,i)=>code(i+1));
const snapshot=async (country,back,order,source='same')=>{
 const cid=country+'_'+back;
 await env.DB.prepare('INSERT INTO trending_charts(id,store,country,data_day,observed_at,source,depth,digest,category) VALUES(?,?,?,?,?,?,?,?,?)').bind(cid,'ios',country,dayAgo(back),stamp,source,order.length,cid,'puzzle').run();
 await env.DB.batch(order.map((id,i)=>env.DB.prepare('INSERT INTO trending_chart_entries(chart_id,rank,app_id,title,publisher,rating,released) VALUES(?,?,?,?,?,?,?)').bind(cid,i+1,id,'Game | '+id,'Studio',3.4,dayAgo(18))));
};
await snapshot('TH',0,ids);
const newList=await lookup('hunter',fscope);
assert.equal(newList.digest.comparable,0);
assert.equal(newList.items[0].metrics.spread,null);
const sw=(arr,x,y)=>{const result=[...arr];[result[x-1],result[y-1]]=[result[y-1],result[x-1]];return result;};
const before=sw(sw(sw(sw(ids,1,21),2,3),50,51),7,26);
await snapshot('TH',1,before);
await snapshot('TH',2,sw(ids,2,4));
await snapshot('TH',3,sw(ids,2,5));
await snapshot('TH',7,sw(ids,1,60));
await snapshot('PH',0,ids);
await snapshot('PH',2,before); // gap at D-1
await snapshot('ID',0,ids);
await snapshot('ID',1,before,'other');
await snapshot('SG',0,ids);
await snapshot('SG',1,[...ids].reverse());
await snapshot('US',0,ids);
await snapshot('US',1,ids.slice(0,30));
await snapshot('JP',0,ids);
const previousJP=[...ids];previousJP[12]=code(78);
await snapshot('JP',1,previousJP);
const hist=await lookup('hunter',fscope);
const entry=n=>hist.items.find(a=>a.id===code(n));
assert.equal(entry(1).daily,20);assert.ok(entry(1).signal);
assert.equal(entry(1).week,59);assert.equal(entry(1).metrics.velocity,20);
assert.equal(entry(7).daily,19);assert.ok(!entry(7).signal);
assert.equal(entry(2).streak,3);assert.ok(entry(50).entered);
assert.equal(hist.digest.comparable,4);
assert.equal(hist.digest.shortlist.length,10);
assert.equal(hist.digest.shortlist[0].id,code(2)); // two countries, then longest streak
assert.equal(hist.digest.shortlist[0].signals.find(x=>x.country==='TH').proof.length,4);
assert.equal(hist.digest.shortlist[0].name,'Game | '+code(2));
assert.equal((await lookup('hunter',{...fscope,country:'JP'})).items.find(a=>a.id===code(13)).entered,true);
assert.equal((await lookup('hunter',{...fscope,country:'US'})).items.find(a=>a.id===code(35)).entered,false);
const digest=await run('hunter-digest',fscope,true);
assert.equal((await run('hunter-digest',fscope,true)).digestId,digest.digestId);
assert.equal((await env.DB.prepare('SELECT COUNT(*) n FROM hunter_digests').first()).n,1);
const chosen={...fscope,appId:code(1),chartId:'TH_0'};
assert.equal((await api('blueprint',{...chosen,chartId:'SG_0'},true))[0],409);
const rss={id:{label:'https://itunes.apple.com/th/rss/customerreviews/page=1/id='+chosen.appId+'/sortby=mostrecent/json'},updated:{label:stamp},
 entry:Array.from({length:12},(_,i)=>({id:{label:String(i+100)},'im:rating':{label:i<4?'1':'5'},content:{label:i<4?'quảng cáo che màn hình':'ổn định'},updated:{label:stamp}}))};
rss.entry.push(rss.entry[0]);
assert.equal((await api('review-feed',{...chosen,feed:{...rss,id:{label:'wrong'}}},true))[0],422);
assert.equal((await api('review-feed',{...chosen,feed:{...rss,updated:{label:dayAgo(5)}}},true))[0],422);
assert.equal((await run('review-feed',{...chosen,feed:rss},true)).scan.rows.length,12);
const full=await lookup('hunter-detail',chosen);
assert.equal(full.app.feedback.count,4);assert.equal(full.app.feedback.imported,true);
assert.equal(full.app.score,100);assert.equal(full.app.coverage,100);
assert.equal(full.peers.length,3);assert.equal(full.markets.length,6);
const preview=await run('blueprint',chosen,true);
assert.equal(preview.settings.name,'TAKI Vườn Sắc');
assert.equal(preview.alternatives.length,7);
assert.ok(preview.markdown.includes('100/100')&&preview.markdown.includes('RSS Apple'));
assert.ok(!preview.markdown.includes('quảng cáo che màn hình'));
assert.equal((await api('freeze',{...chosen,previewId:'bad'},true))[0],409);
assert.equal((await api('freeze',{...chosen,previewId:preview.id,settings:{name:'changed'}},true))[0],409);
for(let i=0;i<2;i++)assert.equal((await run('freeze',{...chosen,settings:preview.settings,previewId:preview.id},true)).id,preview.id);
assert.equal((await lookup('project-specs',fscope)).items.length,1);
assert.equal((await lookup('project-specs',{...fscope,specId:preview.id})).markdown,preview.markdown);
assert.equal((await api('query',{...fscope,country:'SG',resource:'project-specs',specId:preview.id},true))[0],404);
assert.equal((await api('query',{...fscope,resource:'freeze'},true))[0],400);
for(const [kind] of preview.alternatives){
 const spec=await run('blueprint',{...chosen,settings:{name:'Test <button> | title',kind}},true);
 assert.ok(spec.markdown.includes('&lt;button&gt;')&&!spec.markdown.includes('<button>')&&spec.markdown.includes('## Truy xuất nguồn'));
}
console.log('Passed missing dates, source changes, Top 50, streaks, 7-day deltas, ranking ties, 10 leaders, full score, Apple reviews, immutable specs, 7 templates and archive scoping.');

const advice=await run('assistant',{...fscope,question:'Top 5 app nên nghiên cứu'},true);
assert.equal(advice.next,'hunter');assert.equal(advice.items.length,5);assert.equal(advice.items[0].score,100);
console.log('Passed assistant opportunity ranking.');

// Niche pipeline. One country with a complete pair plus an incomplete games chart.
const v16={country:'MY',day:baseDay};
const makeTop=async (store,category,titles,depth=100)=>{
 const id='niche_'+store+'_'+category;
 await env.DB.prepare('INSERT INTO trending_charts(id,store,country,data_day,observed_at,source,depth,digest,category) VALUES(?,?,?,?,?,?,?,?,?)').bind(id,store,v16.country,baseDay,stamp,'Same source',depth,id,category).run();
 const names=Array.from({length:depth},(_,idx)=>titles[idx]||'Sample item '+idx);
 await env.DB.batch(names.map((name,i)=>env.DB.prepare('INSERT INTO trending_chart_entries(chart_id,rank,app_id,title,publisher) VALUES(?,?,?,?,?)')
  .bind(id,i+1,store==='ios'?String(10100000+i):'app.example.n'+i,name,'Maker '+i)));
};
const mockNames=['CapCut','Meitu','Short Drama','Grab','WhatsApp','Canva','Music Player','TikTok','Google Sheets','Google Maps','ChatGPT','Lazada','Duolingo','Pregrabbed','Home ChatGPTx','Apple Music'];
await makeTop('ios','all',mockNames);
const once=await lookup('niches',v16);
assert.equal(once.positions,100);assert.equal(once.picks.length,0);assert.ok(once.items.every(x=>!x.rare));
await makeTop('android','all',mockNames);
await makeTop('ios','games',['Block Blast!'],51);
await makeTop('android','games',['Block Blast!']);
const news=await run('daily-ideas',v16,true);
assert.equal(news.picks.length,10);assert.equal(news.positions,351);
assert.equal(new Set(news.picks).size,10);

const latest=await lookup('niches',{...v16,briefId:news.id});
assert.ok(latest.items.every(x=>x.score<=x.coverage&&x.coverage<=100));
assert.equal(latest.items.find(x=>x.key==='block').full,false);
assert.ok(!news.picks.includes('block'));
assert.equal(latest.items.find(x=>x.key==='rides').apps.length,2);
assert.equal(latest.items.find(x=>x.key==='assistant').apps.length,2);
assert.equal((await run('daily-ideas',v16,true)).id,news.id);
assert.equal((await env.DB.prepare('SELECT COUNT(*) n FROM niche_briefs').first()).n,1);
assert.equal((await api('query',{...v16,country:'US',briefId:news.id,resource:'niches'},true))[0],404);
assert.equal((await lookup('niches',{...v16,day:dayAgo(4)})).positions,0);
assert.equal((await api('niche-search',{...v16,day:dayAgo(4),key:'edit'},true))[0],409);
assert.equal((await api('query',{...v16,resource:'daily-ideas'},true))[0],400);
const choice={...v16,briefId:news.id,key:'edit',store:'ios'};
const draft=await lookup('idea-spec',choice);
assert.ok(draft.markdown.includes('CapCut')&&draft.markdown.includes('TAKI Cắt Đơn')&&draft.markdown.includes('Chưa có dữ liệu độc lập'));
const size={...choice,observed:3000,low:5,high:10,sample:'Measured installs',benchmark:'Coverage study',aligned:true};
for(const bad of [{observed:0},{high:102},{low:0},{low:15},{low:'1'},{aligned:false},{benchmark:'Measured installs'},{observed:12.3}]){
 assert.equal((await api('niche-size',{...size,...bad},true))[0],422);
}
const calc=await run('niche-size',size,true);
assert.equal(calc.lower,30000);assert.equal(calc.upper,60000);
assert.equal((await lookup('niches',v16)).volumes.length,0);
assert.equal((await api('niche-size',{...size,save:true,previewId:'old'},true))[0],409);
for(let i=0;i<2;i++)await run('niche-size',{...size,save:true,previewId:calc.id},true);
assert.equal((await lookup('niches',v16)).volumes.length,1);
assert.equal((await api('save-idea-spec',{...choice,previewId:draft.id},true))[0],409);
for(const store of ['ios','android']){
 const rows=Array.from({length:20},(_,i)=>({id:store+'test'+i,name:i<3?'Video Editor':'Item '+i,rank:i+1}));
 await env.DB.prepare('INSERT INTO keyword_scans VALUES(?,?,?,?,?,?,?)').bind('mock-'+store,store,'MY','video editor','video editor',stamp,JSON.stringify(rows)).run();
}
const enriched=(await lookup('niches',v16)).items.find(x=>x.key==='edit');
assert.equal(enriched.supported,true);
const fresh=await lookup('idea-spec',choice);
assert.ok(fresh.markdown.includes('30000–60000')&&fresh.markdown.includes('3/20'));
const exported=await run('save-idea-spec',{...choice,previewId:fresh.id},true);
assert.equal((await lookup('project-specs',{...v16,store:exported.store,specId:exported.id})).markdown,fresh.markdown);
const reportMd=await lookup('niche-report',v16);assert.match(reportMd.markdown,/10 ý tưởng/);
assert.equal((await run('assistant',{...v16,question:'Ngách nào ít cạnh tranh?'},true)).next,'niches');
assert.equal((await env.DB.prepare("SELECT COUNT(*) n FROM niche_volume").first()).n,1);
console.log('Passed 1.6 country coverage, sparse titles, dated briefs, keyword checks, estimates, error handling, idempotency, exports and assistant.');

// V1.7 tests use isolated mock storefronts with no calls to real stores.
const v17={...scope,appId:rows[0].id};
const untouched=await lookup('rival',v17);
assert.equal(untouched.profile,null);
assert.equal(untouched.observations,0);
assert.equal(untouched.history.length,0);
assert.equal((await api('query',{...v17,resource:'rival-capture'},true))[0],400);
assert.equal((await api('rival-capture',{...v17,day:yesterday},true))[0],409);
assert.equal((await api('rival-capture',{...v17,country:'DE'},true))[0],404);
assert.equal((await api('rival-capture',{...v17,file:{id:v17.appId,country:'TH'}},true))[0],422);
assert.equal((await api('rival-monitor',{...v17,enabled:'true'},true))[0],422);
await run('rival-monitor',{...v17,enabled:true},true);
assert.equal((await lookup('rival-plan')).items.length,1);
const versionRows=['3.2','3.1','3.0'].map((v,i)=>({primarySubtitle:v,secondarySubtitle:dayAgo(2+i*5),text:'Update '+v}));
const shelfMapping={
 mostRecentVersion:{items:[versionRows[0]],seeAllAction:{pageData:{shelves:[{items:versionRows}]}}},
 description:{items:[{paragraph:{text:'Monthly subscription available.'}}]},
 product_media_phone_:{items:[{screenshot:{template:'https://is1-ssl.mzstatic.com/test/{w}x{h}{c}.{f}',width:1080,height:1920}},{screenshot:{template:'https://example.org/wrong',width:20,height:20}}]}
};
const appleRecord={intent:{storefront:'vn',id:v17.appId},data:{lockup:{title:'App A',adamId:v17.appId,subtitle:'A',offerDisplayProperties:{hasInAppPurchases:true}},shelfMapping}};
const ld={name:'App A','@type':'SoftwareApplication',author:{name:'Official Studio'},offers:{price:'0',priceCurrency:'VND'}};
const html=`<script type="application/ld+json">${JSON.stringify(ld)}</script><script id="serialized-server-data">${JSON.stringify({data:[appleRecord]})}</script>`;
let newCalls=0;
globalThis.fetch=async url=>{newCalls++;assert.equal(url,'https://apps.apple.com/vn/app/id11111111');return new Response(html);};
const snap17=await run('rival-capture',v17,true);
assert.ok(snap17.id);assert.equal((await run('rival-capture',v17,true)).cached,true);
assert.equal(newCalls,1);
assert.equal((await lookup('rival-plan')).items.length,0);
const dated=await lookup('rival',{...v17,day:yesterday});
assert.equal(dated.profile,null);
const firstRival=await lookup('rival',{...v17,peerId:rows[1].id});
assert.equal(firstRival.history.length,3);
assert.equal(firstRival.median,5);
assert.equal(firstRival.profile.price,'Miễn phí');
assert.equal(firstRival.profile.subscriptionMention,true);
assert.equal(firstRival.profile.assets.length,1);
assert.equal(firstRival.orientations.portrait,1);
assert.equal(firstRival.signals.length,3);
assert.equal(firstRival.keywords[0].rank,null);
assert.equal(firstRival.keywords[0].peerRank,1);
assert.ok(firstRival.feedback?.low>0);
assert.equal(firstRival.monitoring,true);
assert.equal((await api('query',{...v17,resource:'rival',peerId:v17.appId},true))[0],422);
const earlier={...firstRival.profile,price:'45.000 VND',releases:firstRival.profile.releases.slice(1),assets:[{url:'https://is1-ssl.mzstatic.com/old.jpg'}]};
await env.DB.prepare('INSERT INTO rival_snapshots VALUES(?,?,?,?,?,?,?,?)').bind('past','ios','VN',v17.appId,yesterday,yesterday+'T01:00:00.000Z','direct',JSON.stringify(earlier)).run();
const revised=await lookup('rival',v17);
assert.equal(revised.observations,2);assert.equal(revised.history.length,3);
assert.equal(revised.updates[0].changes.length,3);
assert.equal((await lookup('rival',{...v17,day:yesterday})).profile.price,'45.000 VND');
const file17=await lookup('rival-md',v17);
assert.ok(file17.markdown.includes('45.000 VND')&&file17.markdown.includes('https://apps.apple.com/vn/app/id11111111'));
assert.equal((await run('assistant',{...v17,question:'Hồ sơ đối thủ'},true)).snapshot,snap17.id);
await run('rival-monitor',{...v17,enabled:false},true);
assert.equal((await lookup('rival',v17)).monitoring,false);
const play17={store:'android',country:'VN',appId:'vn.example.a1',collection:'top_paid',category:'games'};
const p17=[];
p17[0]=['GameB'];p17[77]=['vn.example.a1'];p17[48]=['Chứa quảng cáo'];p17[19]=['10.000 ₫ mỗi mặt hàng'];
p17[78]=[[[null,2,[1334,750],[null,null,'https://play-lh.googleusercontent.com/example']]]];
p17[140]=[[['1.2.3']]];p17[145]=[['Date',[Math.floor(Date.parse(stamp)/1000)]]];
globalThis.fetch=async()=>new Response(`<script>AF_initDataCallback({key: 'ds:5', data:${JSON.stringify([null,[null,null,p17]])}, sideChannel: {}});</script>`);
await run('rival-capture',play17,true);
const gp17=await lookup('rival',play17);
assert.equal(gp17.profile.price,null);assert.equal(gp17.profile.ads,'Chứa quảng cáo');
assert.equal(gp17.profile.assets[0].width,750);
assert.equal(gp17.profile.releases[0].version,'1.2.3');
assert.equal((await api('rival-capture',{...play17,appId:'vn.example.a2'},true))[0],502);
const import17={...gp17.profile,captured:stamp,id:'vn.example.a2',sourceUrl:'https://play.google.com/store/apps/details?id=vn.example.a2&hl=vi&gl=vn'};
assert.equal((await run('rival-capture',{...play17,appId:'vn.example.a2',file:import17},true)).origin,'file');
globalThis.fetch=async()=>new Response('',{status:503});
assert.equal((await api('rival-capture',{...play17,appId:'vn.example.a3'},true))[0],502);
assert.equal((await lookup('rival',play17)).observations,1);
console.log('Passed listing ID checks, history, time scopes, monitor settings, ASO, Apple and Play metadata, cache, images, strategy and Markdown.');

// V1.8. Generated specs must keep market evidence, UX, API and SQL consistent.
const v18={country:'MY',day:baseDay,key:'shortfilm',briefId:news.id};
const menu18=await lookup('builder',v18);
assert.equal(menu18.candidates.length,2);
assert.deepEqual(new Set(menu18.candidates.map(c=>c.store)),new Set(['ios','android']));
const selected18=menu18.candidates.map(x=>x.ref);
const project18={...v18,refs:selected18,config:{...menu18.defaults,price:250000,volume:40,options:['share','feedback','coach','resume']}};
const pack18=await run('builder-preview',project18,true);
assert.equal(pack18.files.length,13);
assert.equal(pack18.metrics.screens,11);assert.equal(pack18.metrics.tests,29);
assert.match(pack18.business.scenario,/10.000.000/);
assert.equal((await lookup('builder-history',v18)).items.length,0);
const readPack=(p,n)=>p.files.find(f=>f.name.startsWith(n+'_')).content;
assert.ok(readPack(pack18,'02').includes('Short Drama'));
assert.ok(readPack(pack18,'11').includes('Để anh suy nghĩ thêm'));
assert.ok(readPack(pack18,'05').includes('CREATE TABLE feedback'));
assert.ok(JSON.parse(readPack(pack18,'06')).paths['/runs/{id}/feedback']);
const parsed18=JSON.parse(readPack(pack18,'10'));
assert.equal(parsed18.screens.length,parsed18.features.length);
assert.ok(parsed18.links.every(([from,to])=>[from,to].every(code=>parsed18.screens.find(s=>s.id===code))));
assert.ok(new Set(parsed18.screens.map(x=>x.event)).size===parsed18.screens.length);
assert.ok(parsed18.screens.every(x=>readPack(pack18,'07').includes(x.event.replaceAll('_','\\_'))));
for(const refs of [[],selected18.slice(0,1),[selected18[0],selected18[0]],['ios|999999',selected18[1]],menu18.extras.slice(0,2).map(c=>c.ref)]){
 assert.equal((await api('builder-preview',{...project18,refs},true))[0],422);
}
for(const update of [{name:''},{platform:'other'},{model:'bad'},{focus:'no'},{price:-1},{price:1,volume:0},{options:['bad']}]){
 assert.equal((await api('builder-preview',{...project18,config:{...project18.config,...update}},true))[0],422);
}
assert.equal((await api('query',{...project18,resource:'builder-save'},true))[0],400);
assert.equal((await api('builder-save',{...project18,previewId:'bad'},true))[0],409);
for(let n=0;n<2;n++)assert.equal((await run('builder-save',{...project18,previewId:pack18.id},true)).id,pack18.id);
assert.equal((await lookup('builder-history',v18)).items.length,1);
assert.equal((await api('query',{country:'JP',resource:'builder-history',packId:pack18.id},true))[0],404);
const modified18={...project18,config:{...project18.config,model:'free',options:[],extra:'=FORMULA()',name:'</script><img src=x>'}};
const alternative=await run('builder-preview',modified18,true);
assert.notEqual(alternative.id,pack18.id);assert.equal(alternative.config.price,0);assert.equal(alternative.metrics.screens,7);
assert.ok(!readPack(alternative,'05').includes('CREATE TABLE feedback'));
assert.ok(!readPack(alternative,'11').includes('</script><img'));
assert.equal((await api('builder-save',{...modified18,previewId:pack18.id},true))[0],409);
const lock18=await lookup('builder-history',{...v18,packId:pack18.id});
assert.deepEqual(lock18.files,pack18.files);
const zip18=await worker.fetch(new Request('https://app.example/packs/'+pack18.id+'.zip'),env);
assert.equal(zip18.status,200);
assert.equal(zip18.headers.get('Content-Type'),'application/zip');
const bytes18=new Uint8Array(await zip18.arrayBuffer());
assert.equal(bytes18[0],80);assert.equal(bytes18[1],75);
assert.equal((await worker.fetch(new Request('https://app.example/packs/'+'f'.repeat(64)+'.zip'),env)).status,404);
const game18=await lookup('builder',{...v18,key:'block'});
const playPack=await run('builder-preview',{...v18,key:'block',refs:game18.candidates.map(c=>c.ref)},true);
assert.ok(readPack(playPack,'04').includes('garden')&&readPack(playPack,'01').includes('luống'));
assert.equal(playPack.config.platform,'mobile');assert.equal(playPack.config.model,'pack');
console.log('Passed multi-store builder, 13 files, evidence selection, validation, consistency, ZIP, immutable versions and market isolation.');

// V1.9. A missing comparison must never be read as a new release or an exact rank jump.
const board19=await lookup('business',v16);
assert.equal(board19.positions,351);
assert.equal(board19.withHistory,0);
assert.ok(board19.ranked.length&&board19.ranked.every(x=>x.score<=x.coverage&&x.coverage<=100&&x.factors.momentum===null));
assert.ok(board19.ranked.every((x,i,arr)=>x.position===i+1&&(!i||arr[i-1].score>=x.score)));
assert.equal(board19.topics.find(t=>t.key==='block').shops.find(s=>s.store==='ios').index,null);
assert.equal(board19.topics.find(t=>t.key==='edit').shops.find(s=>s.store==='ios').index,18);
assert.equal((await lookup('business',{...v16,day:dayAgo(10)})).ranked.length,0);
assert.equal((await api('query',{...v16,resource:'business',day:'2026-02-31'},true))[0],422);
const history19=async (back,store,source,firstRank)=>{
 const id='bi_'+store+'_'+back;
 await env.DB.prepare('INSERT INTO trending_charts(id,store,country,data_day,observed_at,source,depth,digest,category) VALUES(?,?,?,?,?,?,?,?,?)')
 .bind(id,store,'MY',dayAgo(back),stamp,source,100,id,'all').run();
 await env.DB.batch(Array.from({length:100},(_,i)=>env.DB.prepare('INSERT INTO trending_chart_entries(chart_id,rank,app_id,title) VALUES (?,?,?,?)')
 .bind(id,i+1,i+1===firstRank?(store==='ios'?'10100000':'app.example.n0'):String(90000000+i),'Seed')));
};
await history19(1,'ios','Same source',52);
await history19(7,'ios','Same source',36);
await history19(1,'android','Unrelated source',88);
const later19=await lookup('business',v16);
const rise19=later19.ranked.find(a=>a.id==='10100000'&&a.category==='all');
assert.deepEqual([rise19.d1,rise19.d7,rise19.burst,rise19.entered,rise19.recent],[51,35,true,true,false]);
assert.ok(later19.ranked.filter(x=>x.store==='android').every(x=>x.d1===null&&x.entered===false));
assert.ok(later19.moves.some(a=>a.entered&&!a.burst&&a.d1===null));
const assumptions19={model:'plan',title:'Case 19',low:3000,high:9000,price:99000,fee:15,rateLow:1,rateHigh:4,days:40,rate:1500000,setup:10000000,operating:3500000,marketing:4500000};
const args19={...choice,input:assumptions19};
const preview19=await run('business-case',args19,true);
const plan19=preview19.model;
assert.deepEqual([plan19.cost,plan19.fixed,plan19.breakeven,plan19.hurdle],[70000000,8000000,96,165]);
assert.deepEqual(plan19.scenarios.map(s=>s.payback),[null,16,4]);
assert.deepEqual(plan19.scenarios.map(s=>s.cash),[-5475500,4622500,22294000]);
assert.equal(plan19.scenarios[1].year,-14530000);
assert.ok(plan19.scenarios.every(s=>s.balance[0]===-plan19.cost&&s.balance[12]===s.year));
assert.equal(plan19.interval,null);
assert.equal((await lookup('business-history',v16)).items.length,0);
assert.equal((await api('query',{...args19,resource:'business-case'},true))[0],400);
assert.equal((await api('business-case',{...args19,save:true,previewId:'old'},true))[0],409);
for(let i=0;i<2;i++){
 const saved=await run('business-case',{...args19,save:true,previewId:preview19.id},true);
 assert.ok(saved.created);assert.equal(saved.id,preview19.id);
}
const historyCases19=await lookup('business-history',v16);
assert.equal(historyCases19.items.length,1);assert.equal(historyCases19.items[0].cash,4622500);
assert.deepEqual((await lookup('business-history',{...v16,caseId:preview19.id})).model,plan19);
assert.equal((await api('query',{resource:'business-history',country:'JP',caseId:preview19.id},true))[0],404);
const sample19={...assumptions19,model:'sample',source:'Publisher',panel:'Survey',observed:4500,hits:100,size:1000,aligned:true,captureLow:2,captureHigh:4,measured:true,paid:10,trial:300,evidence:'Trial',samePrice:true};
const estimated19=(await run('business-case',{...args19,input:sample19},true)).model;
assert.deepEqual(estimated19.totals,[37453,45000,54276]);
assert.deepEqual(estimated19.scenarios.map(s=>s.gross),[1386000,4455000,12969000]);
assert.ok(Math.abs(estimated19.conversion[0]-.018205)<.00001);
const emptyTrial19=await run('business-case',{...args19,input:{...sample19,paid:0,fee:100}},true);
assert.equal(emptyTrial19.model.conversion[0],0);assert.equal(emptyTrial19.model.breakeven,null);
assert.equal(emptyTrial19.model.scenarios[2].payback,null);
const fixed19={...assumptions19,model:'saved',volumeId:calc.id,captureLow:3,captureHigh:4};
assert.deepEqual((await run('business-case',{...args19,input:fixed19},true)).model.totals,[30000,45000,60000]);
assert.equal((await api('business-case',{...args19,store:'android',input:fixed19},true))[0],422);
for(const bad of [{rateLow:7,model:'plan',measured:false},{fee:101},{days:-1},{aligned:false},{hits:1001},{hits:0},{samePrice:false},{paid:301},{price:null},{panel:'publisher'},{captureLow:6}]){
 assert.equal((await api('business-case',{...args19,input:{...sample19,...bad}},true))[0],422);
}
const files19=(await lookup('business-report',v16)).files;
assert.equal(files19.length,5);assert.ok(files19.every(x=>!x.content.includes('undefined')));
const download19=await worker.fetch(new Request('https://app.example/business/MY/'+baseDay+'.zip'),env);
assert.equal(download19.status,200);assert.equal(download19.headers.get('Content-Type'),'application/zip');
assert.equal((await worker.fetch(new Request('https://app.example/business/MY/'+dayAgo(9)+'.zip'),env)).status,404);
console.log('Passed business ranking, trend thresholds, partial charts, Wilson estimates, scenarios, payback, isolated history and export.');
await import('./verify-scanner.mjs');
await import('./verify-money.mjs');
await import('./verify-validation.mjs');
await import('./verify-aso.mjs');
await import('./verify-aso-pacing.mjs');
await import('./verify-studio.mjs');
await import('./verify-market-evidence.mjs');
await import('./verify-owned.mjs');
await import('./verify-visibility.mjs');
await import('./verify-mcp.mjs');
await import('./verify-coverage-health.mjs');
await import('./verify-products.mjs');
await import('./verify-review-audit.mjs');
await import('./verify-experiments.mjs');
await import("./verify-factory.mjs");
