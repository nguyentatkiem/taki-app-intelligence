// A point is a research priority, not a revenue estimate or success probability.
const scoringVersion = 'TAKI-RD-1.4.1';
const dayMilliseconds = 86400000;
const shiftDay = (day, offset) => new Date(Date.parse(day)+offset*dayMilliseconds).toISOString().slice(0,10);
const pointRules = [
 ['rank','Vị trí hiện tại',20,'Top 10, 25, 50, 100 hoặc sâu hơn lần lượt nhận 20, 16, 12, 8 hoặc 4 điểm.'],
 ['spread','Độ phủ quốc tế',15,'Tối thiểu 2 nước có bảng. Cộng 3 điểm mỗi nước bổ sung có cùng mã app, tối đa 15.'],
 ['velocity','Đà tăng hạng',20,'Mỗi bậc tăng ròng sau 7 ngày được 1 điểm, tối đa 20. Cần đủ hai mốc cùng nguồn.'],
 ['age','Độ mới',10,'Phát hành dưới 30 ngày được 10 điểm, dưới 90 ngày được 7, dưới 180 ngày được 3.'],
 ['rating','Khoảng trống điểm sao',10,'Điểm dưới 3,5 được 10 điểm, dưới 4 được 7, dưới 4,3 được 3.'],
 ['pain','Vấn đề lặp lại',25,'Cần ít nhất 10 nhận xét và 3 nhận xét thấp sao cùng chủ đề. Mỗi điểm % của chủ đề nổi bật trên toàn bộ mẫu được 1 điểm, tối đa 25.']
];
function opportunityScore(app){
 const rank=app.rank, age=app.age, rating=app.rating;
 const metrics={
   rank:rank<=10?20:rank<=25?16:rank<=50?12:rank<=100?8:4,
   spread:app.measured<2?null:Math.min(15,(app.reach-1)*3),
   velocity:app.week===null?null:Math.max(0,Math.min(app.week,20)),
   age:age===null?null:age<30?10:age<90?7:age<180?3:0,
   rating:rating===null?null:rating<3.5?10:rating<4?7:rating<4.3?3:0,
   pain:null
 };
 const feedback=app.feedback;
 if(feedback?.total>=10){
   if(feedback.count>=3)metrics.pain=Math.min(25,Math.round(100*feedback.count/feedback.total));
   else if(feedback.low===0||feedback.unknown===0)metrics.pain=0;
 }
 const score=Object.values(metrics).reduce((sum,v)=>sum+(v??0),0);
 const coverage=pointRules.reduce((sum,[key,,max])=>sum+(metrics[key]===null?0:max),0);
 return {score,coverage,metrics};
}
function feedbackSummary(record){
 const seen=new Set(), counts=new Map();
 let total=0,low=0,imported=false;
 for(const review of JSON.parse(record.result_json)){
   if(!review.text||!review.id||seen.has(review.id)||review.stars<1||review.stars>5)continue;
   seen.add(review.id);total++;if(review.via==="apple_file")imported=true;
   if(review.stars>2)continue;
   low++;
   const topic=review.topic||'Chưa rõ';
   counts.set(topic,(counts.get(topic)||0)+1);
 }
 const sorted=[...counts].filter(([t])=>t!=='Chưa rõ').sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 return {scan:record.id,at:record.observed_at,imported,total,low,topic:sorted[0]?.[0]||null,count:sorted[0]?.[1]||0,unknown:counts.get('Chưa rõ')||0,ads:counts.get('Quảng cáo')||0,topics:sorted};
}
async function feedbackForChart(db,scope,chart){
 const lower=shiftDay(chart.data_day,-29)+'T00:00:00+07:00';
 const upper=shiftDay(chart.data_day,1)+'T00:00:00+07:00';
 // Retrieve one recent scan per app. Crunch duplicate review IDs only in that scan.
 const input=await list(db,`WITH recent AS (
   SELECT s.id,s.app_id,row_number() OVER(PARTITION BY s.app_id ORDER BY s.observed_at DESC,s.id DESC) AS ord
   FROM review_scans s JOIN trending_chart_entries e ON e.chart_id=? AND e.app_id=s.app_id
   WHERE s.store=? AND s.country=? AND s.observed_at>=? AND s.observed_at<?)
   SELECT s.id,s.app_id,s.observed_at,s.result_json FROM recent r JOIN review_scans s ON s.id=r.id WHERE r.ord=1`,
   chart.id,scope.store,scope.country,new Date(lower).toISOString(),new Date(upper).toISOString());
 return new Map(input.map(r=>[r.app_id,feedbackSummary(r)]));
}
// Across countries we only compare exact IDs on the same store, category and list.
// D1 aggregates each national ranking into a compact ID/rank map.
async function dayCharts(db,scope,day){
 const records=await list(db,`WITH candidates AS (
  SELECT c.id,c.country,c.data_day,c.source,coalesce(c.verified_depth,c.depth) AS size,
   row_number() OVER(PARTITION BY c.country,c.data_day ORDER BY COALESCE(c.source_updated,c.observed_at) DESC,c.observed_at DESC,c.id DESC) AS ord
  FROM trending_charts c WHERE c.store=? AND c.category=? AND c.collection=?
   AND ((c.data_day BETWEEN ? AND ?) OR (c.data_day=? AND c.country=?)))
  SELECT c.id,c.country,c.data_day,c.source,c.size,json_group_object(e.app_id,e.rank) ranks
  FROM candidates c JOIN trending_chart_entries e ON e.chart_id=c.id
  WHERE c.ord=1 GROUP BY c.id`,scope.store,scope.category,scope.collection,shiftDay(day,-3),day,shiftDay(day,-7),scope.country);
 const grouped=new Map();
 for(const line of records){
   const ranks=JSON.parse(line.ranks);
   if(Object.keys(ranks).length!==line.size)continue;
   if(!grouped.has(line.country))grouped.set(line.country,new Map());
   grouped.get(line.country).set(line.data_day,{...line,ranks});
 }
 const result=[];
 for(const [country,days] of grouped){
   const current=days.get(day);
   if(!current)continue;
   const past=offset=>{
     const record=days.get(shiftDay(day,-offset));
     return record?.source===current.source?record:null;
   };
   result.push({country,current,history:[past(1),past(2),past(3)],week:past(7)});
 }
 return result;
}
function growthAt(series,id){
 const rank=series.current.ranks[id], previous=series.history[0];
 const prior=previous?.ranks[id]??null;
 const delta=prior===null?null:prior-rank;
 const entered=rank<=50&&previous?.size>=50&&series.current.size>=50&&(prior===null||prior>50);
 let streak=0,position=rank;
 const marks=[series.current.id];
 for(const earlier of series.history){
   const value=earlier?.ranks[id];
   if(!value||value<=position)break;
   streak++;position=value;marks.push(earlier.id);
 }
 if(!entered&&(delta===null||delta<20)&&streak<3)return null;
 return {id,rank,country:series.country,delta,entered:Boolean(entered),streak,chart:series.current.id,
    proof:streak>=3?marks:[series.current.id,previous.id]};
}
function leadersForDay(series){
 const matches=new Map();
 for(const market of series){
   if(!market.history[0])continue;
   for(const id of Object.keys(market.current.ranks)){
     const signal=growthAt(market,id);
     if(!signal)continue;
     if(!matches.has(id))matches.set(id,{id,best:Infinity,streak:0,signals:[]});
     const item=matches.get(id);
     item.signals.push(signal);
     item.best=Math.min(item.best,signal.rank);
     item.streak=Math.max(item.streak,signal.streak);
   }
 }
 for(const app of matches.values()){
   app.signals.sort((a,b)=>a.rank-b.rank||a.country.localeCompare(b.country));
 }
 const ordered=[...matches.values()].sort((a,b)=>b.signals.length-a.signals.length||b.streak-a.streak||a.best-b.best||a.id.localeCompare(b.id));
 return ordered;
}
async function buildDigest(db,scope,day,series){
 const leaders=leadersForDay(series);
 const shortlist=leaders.slice(0,10);
 if(shortlist.length){
   const ids=shortlist.map(entry=>[entry.signals[0].chart,entry.id]);
   const found=await list(db,`SELECT e.app_id,e.title,e.image FROM json_each(?) j
    JOIN trending_chart_entries e ON e.chart_id=json_extract(j.value,'$[0]') AND e.app_id=json_extract(j.value,'$[1]')`,JSON.stringify(ids));
   const byId=new Map(found.map(e=>[e.app_id,e]));
   for(const entry of shortlist){
     entry.name=byId.get(entry.id)?.title||entry.id;
     entry.image=byId.get(entry.id)?.image||'';
   }
 }
 return {day,store:scope.store,category:scope.category,collection:scope.collection,
    countries:series.length,comparable:series.filter(x=>x.history[0]).length,eligible:leaders.length,shortlist};
}
async function dailyOpportunities(db,scope,day){
 const selectedDay=day||observedDay(now());
 const series=await dayCharts(db,scope,selectedDay);
 if(!series.length)throw problem(409,'Chưa có bảng cho ngày này.');
 const result=await buildDigest(db,scope,selectedDay,series);
 const payload=JSON.stringify(result),id=await hash(payload);
 await sql(db,`INSERT OR IGNORE INTO hunter_digests(id,store,data_day,category,collection,created_at,result)
  VALUES(?,?,?,?,?,?,?)`,id,scope.store,selectedDay,scope.category,scope.collection,now(),payload).run();
 const stored=await sql(db,'SELECT id FROM hunter_digests WHERE id=? AND result=?',id,payload).first();
 if(!stored)throw problem(500,'Chưa xác nhận được bản tổng hợp.');
 return {...result,digestId:stored.id};
}
function rankChange(earlier,app){
 const previous=earlier?.ranks[app.id];
 return previous?previous-app.rank:null;
}
async function hunt(db,scope,day){
 const chart=await findHead(db,scope,day);
 if(!chart)return {chart:null,items:[],rules:pointRules};
 const [apps,series,feedback]=await Promise.all([
   entries(db,chart.id),dayCharts(db,scope,chart.data_day),feedbackForChart(db,scope,chart)
 ]);
 const local=series.find(x=>x.country===scope.country);
 if(local?.current.id!==chart.id)throw problem(409,'Bảng vừa thay đổi. Hãy mở lại để xem phiên bản mới.');
 const counts=new Map();
 for(const app of apps)if(app.publisher)counts.set(app.publisher,1+(counts.get(app.publisher)||0));
 const items=apps.map(app=>{
   const age=Math.floor((Date.parse(chart.data_day)-Date.parse(app.released))/dayMilliseconds);
   const observed=series.filter(s=>s.current.ranks[app.id]);
   const signals=growthAt(local,app.id);
   const item={...app,rating:app.rating>0?app.rating:null,age:age>=0?age:null,reach:observed.length,measured:series.length,
    publisherCount:counts.get(app.publisher)??null,
    daily:rankChange(local.history[0],app),week:rankChange(local.week,app),
    entered:signals?.entered||false,streak:signals?.streak||0,signal:Boolean(signals),
    feedback:feedback.get(app.id)||null};
   return {...item,...opportunityScore(item)};
 });
 items.sort((a,b)=>b.score-a.score||b.coverage-a.coverage||a.rank-b.rank);
 const digest=await buildDigest(db,scope,chart.data_day,series);
 const seen=series.map(m=>({country:m.country,id:m.current.id,size:m.current.size}));
 return {chart,items,rules:pointRules,version:scoringVersion,digest,seen,
    previous:local.history[0]?.id||null,week:local.week?.id||null};
}
async function hunterDetail(db,scope,body,day){
 const report=await hunt(db,scope,day);
 if(!report.chart||report.chart.id!==body.chartId)throw problem(409,'Dữ liệu đã đổi phiên bản. Mở lại Săn cơ hội để cập nhật.');
 const id=validId(scope.store,body.appId),app=report.items.find(a=>a.id===id);
 if(!app)throw problem(404,'Ứng dụng không có trong bảng đã chọn.');
 const markets=await list(db,`SELECT c.id,c.country,e.rank FROM trending_charts c JOIN trending_chart_entries e ON c.id=e.chart_id
   WHERE e.app_id=? AND c.id IN (SELECT value FROM json_each(?)) ORDER BY e.rank,c.country`,id,JSON.stringify(report.seen.map(m=>m.id)));
 const peers=report.items.filter(entry=>entry.id!==id).sort((a,b)=>{
   const related=x=>app.genre&&app.genre===x.genre?1:0;
   return related(b)-related(a)||Math.abs(app.rank-a.rank)-Math.abs(app.rank-b.rank)||a.rank-b.rank;
 }).slice(0,3).map(a=>({id:a.id,name:a.name,rank:a.rank,genre:a.genre,rating:a.rating,publisher:a.publisher}));
 return {version:report.version,chart:report.chart,app,peers,markets,previous:report.previous,week:report.week};
}
async function reviewCandidates(db,scope,day,body){
 const result=await hunt(db,scope,day);
 if(!result.chart||result.chart.data_day!==observedDay(now()))throw problem(409,'Chỉ lấy nhận xét cho bảng ngày hiện tại.');
 const count=Math.max(1,Math.min(5,Math.trunc(Number(body.limit)||3)));
 const targets=result.items.filter(a=>!a.feedback||Date.now()-Date.parse(a.feedback.at)>7*dayMilliseconds).slice(0,count);
 const outcomes=[];
 for(const app of targets){
   try{
    const data=await appReviews(db,scope,app.id,true);
    outcomes.push({id:app.id,ok:true,total:data.rows.length});
   }catch(err){
    outcomes.push({id:app.id,ok:false,reason:err.status?err.message:'Chưa đọc được dữ liệu nhận xét.'});
   }
 }
 return {outcomes,attempted:outcomes.length};
}

async function importReviewFeed(db,scope,body){
 if(scope.store!=='ios')throw problem(422,'Tệp RSS nhận xét chỉ dùng cho App Store.');
 const id=validId('ios',body.appId),feed=body.feed;
 await attributableApp(db,scope,id,body.chartId);
 const expected='https://itunes.apple.com/'+scope.country.toLowerCase()+'/rss/customerreviews/page=1/id='+id+'/sortby=mostrecent/json';
 if(feed?.id?.label!==expected||!Array.isArray(feed.entry)||feed.entry.length>51)
   throw problem(422,'Mã app, thị trường hoặc định dạng tệp RSS không khớp.');
 const time=Date.parse(feed.updated?.label);
 if(!Number.isFinite(time)||time>Date.now()+3600e3||time<Date.now()-2*dayMilliseconds)
   throw problem(422,'Hãy lấy tệp RSS nhận xét được cập nhật trong vòng 48 giờ.');
 const parsed=feed.entry.filter(r=>r?.['im:rating']?.label).map(r=>{
   const at=Date.parse(r.updated?.label);
   if(!/^\d{1,32}$/.test(r.id?.label)||typeof r.content?.label!=='string'||!Number.isFinite(at)||at>time+3600e3)
     throw problem(422,'Nhận xét thiếu mã, nội dung hoặc thời gian hợp lệ.');
   return {id:String(r.id.label),stars:Number(r['im:rating'].label),text:r.content.label,at:new Date(at).toISOString()};
 });
 const samples=cleanReviews(parsed);
 if(!samples.length)throw problem(422,'Tệp không có nhận xét hợp lệ.');
 const tagged=samples.map(row=>({...row,via:'apple_file',sourceAt:new Date(time).toISOString()}));
 return {scan:await appReviews(db,scope,id,true,tagged)};
}

