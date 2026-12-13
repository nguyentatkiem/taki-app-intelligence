// Task phrases concern the proposed MVP. A low rating with a matching phrase is a lead for human review.
const validationTerms={
 examkit:'câu sai|đáp án sai|bộ đề|thi thử|ôn lại|wrong answer|mock test|practice test|incorrect answer',
 assistant:'giao việc|đầu việc|hạn chót|biên bản họp|action items|meeting notes|task assignment',
 messaging:'bàn giao|nhắc hẹn|nhắc lịch|hẹn khách|shift handover|set a reminder|follow up',
 cards:'thẻ nhớ|thẻ học|ôn tập|ôn lại|flashcard|flashcards|spaced repetition',filmcam:'màu ảnh|bộ lọc màu|film filter|color preset',
 scanpdf:'quét tài liệu|thứ tự trang|xuất pdf|scan document|page order|export pdf',widget:'ca làm|lịch làm|shift schedule|work schedule',
 dial:'nhắc nghỉ|tập trung|break reminder|focus timer',record:'thu âm|ghi âm|phát lại|voice recording|playback',
 noteshelf:'đoạn trích|trích dẫn|ghi chú|highlight text|reading notes',icons:'biểu tượng|icon pack|export icons',
 promptkit:'mẫu lệnh|câu lệnh|prompt template|image prompt',sketch:'phác thảo|ghi kích thước|sketch|dimensions',
 shortfilm:'tình huống bán hàng|xử lý từ chối|sales scenario|sales objection',edit:'mở đầu|phụ đề|video dọc|captions|vertical video',
 photo:'ảnh sản phẩm|nền ảnh|product photo|remove background',wallet:'đối soát|chốt ca|đối chiếu|reconciliation',
 marketplace:'giá vốn|phí sàn|lãi đơn|seller fee|profit margin',rides:'đi chung|chung tuyến|carpool|shared ride',
 music:'luyện nói|nhịp nói|speech pacing|speaking practice',video:'kịch bản live|nhắc chữ|teleprompter|live script',
 social:'lịch đăng|lịch nội dung|content calendar|schedule posts',files:'đơn hàng|xuất bảng|offline order|export spreadsheet',
 study:'luyện nói|hội thoại|speaking practice|conversation practice',location:'điểm giao|điểm hẹn|meeting point|delivery point',
 learning:'câu sai|lời giải|wrong answer|answer explanation',fitness:'lịch chạy|bạn chạy|running partner|group run',
 food:'đặt chung|chia tiền|group order|split bill',camera:'ngày chụp|ảnh công trình|timestamp|photo report',
 cube:'xoay khối|lượt xoay|cube rotation',tidy:'sắp xếp|sorting puzzle',bike:'nhịp chạm|tap timing',
 block:'xoay khối|block rotation',tiles:'ghép cặp|tile pair|match tiles',local:'cùng máy|local multiplayer',
 chess:'thế cờ|lời giải|chess puzzle',logic:'manh mối|logic clue',relax:'âm thanh mưa|rain sound',
 rhythm:'lệch nhịp|beat timing',football:'đường chuyền|passing drill',traffic:'xếp lịch|traffic puzzle'
};
const validationFields={price:'Giá tải',iap:'Mua trong app',ads:'Quảng cáo',subscription:'Thuê bao'};
const valRef=(r)=>moneyKey(r.store,r.app_id);
function validationPublisher(name){
 return simplify(name).replace(/\b(incorporated|limited|inc|ltd|llc|plc|co|corporation|corp|company|gmbh|pte)\b/g,' ').replace(/\s+/g,' ').trim();
}
function validationQuote(a,row,review,key,country){
 const text=scrub(review.text),words=' '+simplify(text)+' ';
 const match=(validationTerms[key]||'').split('|').find(w=>w&&words.includes(' '+simplify(w)+' '))||null;
 const modelTopic=imageQualityTopic(text)||review.topic||classify(text);
 const url=a.store==='ios'?'https://itunes.apple.com/'+country.toLowerCase()+'/rss/customerreviews/page=1/id='+encodeURIComponent(a.id)+'/sortby=mostrecent/json':
  storePage({store:a.store,country},a.id)+'&showReviewId='+encodeURIComponent(review.id);
 return {ref:a.ref,title:a.title,publisher:a.publisher,reviewId:review.id,scan:row.id,read:row.observed_at,at:new Date(review.at).toISOString(),
  stars:review.stars,text,storedTopic:review.topic||'',modelTopic,topic:modelTopic,match,url};
}
function validationScores(card){
 const signal=card.apps.reduce((best,a)=>Math.min(best,a.best),101);
 const rank=signal<=5?40:signal<=10?34:signal<=25?26:signal<=50?18:10;
 const types=new Set(card.apps.flatMap(a=>[...(a.paid?['paid']:[]),...(a.gross?['gross']:[])]));
 const days=Math.max(...card.apps.map(x=>x.days));
 card.marketParts=[rank,types.size*10,Math.min(20,card.marketPublishers*5),Math.min(20,(days-1)*4)];
 card.marketScore=card.marketParts.reduce((a,b)=>a+b,0);
 const aligned=card.issues.flatMap(i=>i.quotes.filter(q=>q.aligned));
 card.aligned=aligned.length;
 card.auditMetrics=auditMeasures(card.issues.flatMap(i=>i.quotes));
 card.publishers=new Set(aligned.map(q=>validationPublisher(q.publisher)).filter(Boolean)).size;
 const repetition=Math.max(0,...card.issues.filter(i=>i.label!=='Chưa rõ').map(i=>new Set(i.quotes.filter(q=>q.aligned).map(q=>validationPublisher(q.publisher)).filter(Boolean)).size));
 card.evidenceParts=[Math.min(40,aligned.length*8),Math.min(30,Math.max(0,card.publishers-1)*15),Math.min(20,Math.max(0,repetition-1)*10),aligned.length&&card.sample>=20?10:0];
 card.evidenceScore=card.evidenceParts.reduce((a,b)=>a+b,0);
 const issue=card.issues.find(i=>i.aligned)||card.issues[0];
 card.gaps=[];
 if(!aligned.length)card.gaps.push('Chưa có phản ánh điểm thấp được xác định liên quan đến tác vụ của MVP.');
 if(card.publishers<2)card.gaps.push('Chưa thấy phản ánh liên quan ở hai nhà phát hành phân biệt.');
 if(card.sampled<card.apps.length)card.gaps.push((card.apps.length-card.sampled)+' hồ sơ chưa có lượt lấy mẫu trong 30 ngày.');
 if(!card.experimentResults?.sample)card.gaps.push('Chưa đo mức sẵn sàng trả tiền của khách TAKI.');
 card.action=aligned.length?'Đưa một bản mẫu của tác vụ cho 5 người thuộc nhóm “'+card.audience+'”; ghi số người tự hoàn thành và ai đồng ý thử trả phí.':
  'Phỏng vấn 5 người thuộc nhóm “'+card.audience+'”. Yêu cầu họ kể lần gần nhất gặp vấn đề, cách đang xử lý và chi phí thực tế.';
 card.question=issue?'Đọc trích dẫn nhóm “'+issue.label+'” trước khi chọn người phỏng vấn.':'Lấy thêm nhận xét của hai sản phẩm tham chiếu.';
}
function validationTrend(rows){
 const recent=rows[0],prior=rows[1],changes=[];
 if(!recent)return {current:null,prior:null,changes};
 if(prior)for(const [key,label] of Object.entries(validationFields)){
  const a=prior[key],b=recent[key];if(a===b)continue;
  changes.push({key,label,before:a,after:b,kind:a==null?'new':b==null?'missing':'changed'});
 }
 return {current:recent,prior:prior||null,changes};
}
async function validationInputs(db,country,day,refs){
 const keys=JSON.stringify(refs);
 const join=" JOIN json_each(?) j ON j.value=s.store||'|'||s.app_id ";
 const [scans,snapshots,attempts]=await Promise.all([
  list(db,`WITH ordered AS (SELECT s.id,row_number() OVER(PARTITION BY s.store,s.app_id ORDER BY observed_at DESC,s.id DESC) n
   FROM review_scans s ${join} WHERE country=? AND observed_at>=? AND observed_at<?)
   SELECT s.id,s.store,s.app_id,s.observed_at,s.result_json FROM ordered JOIN review_scans s ON s.id=ordered.id WHERE n=1`,
   keys,country,localMidnight(shiftDay(day,-29)),localMidnight(shiftDay(day,1))),
  list(db,`WITH ordered AS (SELECT s.id,s.store,s.app_id,s.data_day,s.observed_at,
   row_number() OVER(PARTITION BY s.store,s.app_id,s.data_day ORDER BY s.observed_at DESC,s.id DESC) revision
   FROM rival_snapshots s ${join} WHERE country=? AND data_day<=?),
   days AS (SELECT *,row_number() OVER(PARTITION BY store,app_id ORDER BY data_day DESC) n FROM ordered WHERE revision=1)
   SELECT d.store,d.app_id,d.id,d.data_day day,d.observed_at at,json_extract(p.profile,'$.price') price,json_extract(p.profile,'$.iap') iap,
   json_extract(p.profile,'$.ads') ads,CASE WHEN json_extract(p.profile,'$.subscriptionMention')=1 THEN 'Có nhắc đăng ký định kỳ' END subscription
   FROM days d JOIN rival_snapshots p ON d.id=p.id WHERE d.n<=2 ORDER BY d.store,d.app_id,d.n`,keys,country,day),
  list(db,`SELECT store,app_id,kind,day,status,updated_at,detail FROM validation_refresh WHERE country=? AND day BETWEEN ? AND ?
   ORDER BY day DESC,updated_at DESC`,country,shiftDay(day,-7),day)
 ]);
 return {scans,snapshots,attempts};
}
async function validationBoard(db,country,day){
 const b=await moneyBoard(db,country,day),date=b.day;
 const apps=b.records.filter(a=>a.key),refs=apps.map(a=>a.ref);
 const [{scans,snapshots,attempts},decisions,trials,identities]=await Promise.all([validationInputs(db,country,date,refs),auditIndex(db,country,refs),experimentCardResults(db,country,date),productIdentityMap(db,refs)]);
 const scanMap=new Map(scans.map(s=>[valRef(s),s])),prices=new Map(),attemptMap=new Map();
 for(const p of snapshots){const k=valRef(p);if(!prices.has(k))prices.set(k,[]);prices.get(k).push(p);}
 for(const p of attempts){const k=valRef(p)+'|'+p.kind;if(!attemptMap.has(k))attemptMap.set(k,p);}
 const groups=new Map(),queue=[];
 const from=localMidnight(shiftDay(date,-179)),until=localMidnight(shiftDay(date,1));
 for(const a of apps){
  if(!groups.has(a.key))groups.set(a.key,{...b.catalog[a.key],apps:[],sample:0,low:0,sampled:0,excluded:0,topics:new Map()});
  const g=groups.get(a.key),scan=scanMap.get(a.ref),trend=validationTrend(prices.get(a.ref)||[]);
  const item={ref:a.ref,id:a.id,store:a.store,title:a.title,publisher:a.publisher,best:a.best,days:a.days,paid:a.paid,gross:a.gross,chart:a.signals[0].chart,
   collection:a.signals[0].collection,category:a.signals[0].category,url:storePage({store:a.store,country},a.id),trend,sample:0,scan:scan?.id||null,read:scan?.observed_at||null};
  g.apps.push(item);
  if(scan){
   g.sampled++;
   const seen=new Set();
   for(const r of JSON.parse(scan.result_json)){
    if(!r.id||seen.has(r.id)||!r.text||!Number.isInteger(r.stars)||r.stars<1||r.stars>5)continue;
    seen.add(r.id);const stamp=Date.parse(r.at);
    if(!Number.isFinite(stamp)||stamp<Date.parse(from)||stamp>=Date.parse(until)){g.excluded++;continue;}
    g.sample++;item.sample++;if(r.stars>2)continue;g.low++;
    const q=auditApply(validationQuote(a,scan,r,a.key,country),a.key,decisions),label=q.topic;
    if(!g.topics.has(label))g.topics.set(label,[]);g.topics.get(label).push(q);
   }
  }
  for(const [kind,last] of [['reviews',scan?.observed_at?.slice(0,10)],['profile',trend.current?.day]]){
   const observed=kind==='reviews'&&scan?observedDay(scan.observed_at):last;
   const due=!observed||observed<=shiftDay(date,kind==='profile'?-1:-3);
   if(!due)continue;
   const att=attemptMap.get(a.ref+'|'+kind);
   const cooling=att?.status==='failed'&&/HTTP (403|429)\b/.test(att.detail||'')&&att.day>shiftDay(date,-7);
   const state=att?.day===date?att.status:cooling?'cooldown':'pending';
   const available=state==='pending'||(state==='running'&&Date.parse(att.updated_at)<Date.now()-180000);
   queue.push({kind,ref:a.ref,store:a.store,appId:a.id,title:a.title,key:a.key,chartId:item.chart,country,day:date,state,detail:att?.day===date||cooling?att.detail:null,last:observed||null,attempt:att?.day||null,available,best:a.best});
  }
 }
 for(const g of groups.values()){
  g.marketPublishers=new Set(g.apps.map(a=>validationPublisher(a.publisher)).filter(Boolean)).size;
  g.issues=[...g.topics].map(([label,quotes])=>({label,quotes,count:quotes.length,apps:new Set(quotes.map(q=>q.ref)).size,productCoverage:productGroupSummary(quotes.map(q=>q.ref),identities),
   publishers:new Set(quotes.map(q=>validationPublisher(q.publisher)).filter(Boolean)).size,aligned:quotes.filter(q=>q.aligned).length}))
   .sort((a,b)=>b.aligned-a.aligned||b.publishers-a.publishers||b.count-a.count||a.label.localeCompare(b.label));
  for(const issue of g.issues)issue.products=issue.productCoverage.groups;
  g.productCoverage=productGroupSummary(g.apps.map(a=>a.ref),identities);
  g.experimentResults=trials.get(g.key)||null;
  delete g.topics;validationScores(g);
 }
 const cards=[...groups.values()].sort((x,y)=>y.evidenceScore-x.evidenceScore||y.marketScore-x.marketScore||x.key.localeCompare(y.key));
 const picks=cards.slice(0,3),keys=new Set(picks.map(t=>t.key));
 // Each daily batch visits distinct niches first. Oldest previous attempt wins among peers.
 queue.sort((a,b)=>(a.attempt||'').localeCompare(b.attempt||'')||Number(keys.has(b.key))-Number(keys.has(a.key))||a.best-b.best||a.ref.localeCompare(b.ref)||a.kind.localeCompare(b.kind));
 const jobs=[];
 for(const kind of ['profile','reviews']){
  const pending=queue.filter(q=>q.kind===kind&&q.available),used=new Set();
  for(const q of pending){if(used.has(q.key))continue;used.add(q.key);jobs.push(q);}
  jobs.push(...pending.filter(q=>!jobs.includes(q)));
 }
 const anchors=new Set(b.portfolio.map(key=>apps.filter(a=>a.key===key).sort(moneySort)[0]?.ref).filter(Boolean));
 const lane=kind=>{
  const eligible=jobs.filter(x=>x.kind===kind);
  const pinned=eligible.filter(x=>anchors.has(x.ref)).slice(0,3);
  const ordered=[...pinned,...eligible.filter(x=>!pinned.includes(x))];
  if(!ordered.length)return [];
  const first=ordered[0].store,left=ordered.filter(x=>x.store===first),right=ordered.filter(x=>x.store!==first);
  const balanced=[];
  for(let i=0;i<Math.max(left.length,right.length);i++){
   if(left[i])balanced.push(left[i]);
   if(right[i])balanced.push(right[i]);
  }
  return balanced;
 };
 const profileJobs=lane('profile'),reviewJobs=lane('reviews');
 const batch=[];for(let i=0;i<Math.max(profileJobs.length,reviewJobs.length);i++){if(reviewJobs[i])batch.push(reviewJobs[i]);if(profileJobs[i])batch.push(profileJobs[i]);}
 const counts={ideas:cards.length,apps:apps.length,samples:cards.reduce((s,c)=>s+c.sample,0),low:cards.reduce((s,c)=>s+c.low,0),profiles:prices.size,
  changes:cards.flatMap(c=>c.apps).filter(a=>a.trend.changes.some(x=>x.kind==='changed')).length,comparable:[...prices.values()].filter(x=>x.length>1).length};
 return {version:'2.2',country,day:date,dates:b.dates,counts,cards,picks:picks.map(({apps,issues,...rest})=>rest),queue,batch:batch.slice(0,12)};
}

function validationTrialText(c){
 const r=c.experimentResults;
 if(!r?.tested)return '';
 return 'Đã ghi kết quả '+r.tested+' phép thử, tổng '+r.sample+' lượt tham gia, '+r.completed+' lượt tự hoàn thành và '+r.paid+' lượt thực trả tiền. Một người có thể tham gia nhiều phép thử.';
}
