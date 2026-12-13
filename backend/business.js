// Compare the same store, country, category, source, collection and calendar date.
const biVersion='TAKI-BI-1.9.0';
const biWeights={visibility:30,density:20,stores:15,momentum:15,reach:10,reviews:10};
const biDescriptions={visibility:'Vị trí trong bảng',density:'Mật độ đối thủ',stores:'Hiện diện hai kho',momentum:'Đà tăng',reach:'Thị trường khác',reviews:'Phản hồi lặp lại'};
const biLevels=['Ít','Vừa','Nhiều','Thiếu bảng'];
async function biHistory(db,country,date,current){
 const days=[previousDay(date),shiftDay(date,-7)];
 const heads=await list(db,`WITH observations AS (
  SELECT id,store,country,category,source,data_day,min(coalesce(verified_depth,depth),100) AS size,
   row_number() OVER(PARTITION BY store,category,data_day ORDER BY COALESCE(source_updated,observed_at) DESC,observed_at DESC,id DESC) AS pos
  FROM trending_charts WHERE country=? AND data_day IN (?,?) AND collection='top_free' AND category IN ('all','games'))
  SELECT * FROM observations WHERE pos=1`,country,...days);
 const comparable=heads.filter(h=>current.some(c=>c.store===h.store&&c.category===h.category&&c.source===h.source));
 const entries=comparable.length?await list(db,`SELECT chart_id,app_id,rank FROM trending_chart_entries WHERE rank<=100
  AND chart_id IN (SELECT value FROM json_each(?)) ORDER BY chart_id,rank`,JSON.stringify(comparable.map(h=>h.id))):[];
 for(const h of comparable){
  const rows=entries.filter(x=>x.chart_id===h.id);
  if(h.size===rows.length&&rows.every((x,i)=>x.rank===i+1))h.ranks=new Map(rows.map(x=>[x.app_id,x.rank]));
 }
 return new Map(current.map(c=>[c.id,days.map(day=>comparable.find(h=>h.data_day===day&&h.store===c.store&&h.category===c.category&&h.ranks))]));
}
function biMove(app,chart,pair,day){
 const [past,week]=pair,prev=past?.ranks.get(app.id)??null,before=week?.ranks.get(app.id)??null;
 const d1=prev===null?null:prev-app.rank,d7=before===null?null:before-app.rank;
 const age=app.released?Math.floor((Date.parse(day)-Date.parse(app.released.slice(0,10)))/dayMilliseconds):NaN;
 const recent=Number.isFinite(age)&&age>=0&&age<=90;
 const entered=!!(app.rank<=50&&past?.size>=50&&chart.used>=50&&(prev==null||prev>50));
 const burst=app.rank<=50&&(d1>=10||d7>=25);
 const flags=[];
 if(burst)flags.push('Tăng mạnh');
 if(entered)flags.push('Vào Top 50');
 if(recent)flags.push('Ra mắt ≤90 ngày');
 return {prev,before,d1,d7,entered,burst,recent,flags,priorId:past?.id||null,weekId:week?.id||null};
}
function biCompetition(topic,shop){
 const apps=topic.apps.filter(x=>x.store===shop.store);
 const top=apps.filter(x=>x.rank<=20).length;
 // Missing or truncated charts cannot justify an "uncrowded" rating.
 const index=shop.depth===100?Math.min(100,apps.length*8+top*10):null;
 return {...shop,top,index,level:biLevels[index===null?3:index<30?0:index<60?1:2]};
}
function biScore(a,d,both,paired,markets){
 const f=a.feedback;
 const factors={
  visibility:Math.ceil(30*(101-a.rank)/100),
  density:d.index===null?null:Math.round((100-d.index)/5),
  stores:paired?(both?15:0):null,
  momentum:a.d1===null&&a.d7===null&&!a.entered?null:a.burst?15:a.entered?10:(a.d1>0||a.d7>0)?5:0,
  reach:markets<2?null:Math.min(10,2*(a.countries.length-1)),
  reviews:f?.total>=10?(f.count>=3?10:0):null
 };
 return {factors,score:Object.values(factors).reduce((x,y)=>x+(y??0),0),
  coverage:Object.keys(factors).reduce((x,k)=>x+(factors[k]===null?0:biWeights[k]),0)};
}
function biRecommendation(t,rows){
 const best=rows[0],f=rows.find(r=>r.factors.reviews===10),observed=f?.feedback;
 const focus=buildPainFocus[observed?.topic]||(t.category==='games'?'clarity':'speed');
 const [label,move,test]=buildDifferentiators[focus];
 const proof=[best.name+' đạt #'+best.rank+' trên '+storeNames[best.store]+'.',
  t.both?'Có hồ sơ cùng ngách trên hai kho.':'Mới nhận diện ngách ở một kho.',
  observed?observed.count+'/'+observed.total+' nhận xét của '+f.name+' ở mức 1–2 sao cùng chủ đề “'+observed.topic+'”.':'Chưa có nhóm phàn nàn lặp lại đủ mẫu.'];
 const features=[t.input,t.action,t.outcome];
 const risks=(!t.full?'Chưa đủ Top 100 ở cả hai kho. ': '')+(best.competition.level==='Nhiều'?'Nhiều ứng dụng cùng ngách nằm ở đầu bảng. Thử với một nhóm khách hàng hẹp.':'Ít tên khớp có thể do thiếu từ khóa. Cần kiểm tra lại danh mục và nhu cầu.');
 return {key:t.key,label:t.label,category:t.category,name:t.name,audience:t.audience,promise:t.promise,goal:t.goal,price:t.price,
   best:best.ref,score:best.score,coverage:best.coverage,shops:t.shops.map(s=>biCompetition(t,s)),count:rows.length,proof,features,focus,labelFocus:label,move,test,risks,
   action:t.full&&t.both&&best.rank<=50?(observed?'Thử bản mẫu':'Phỏng vấn trước'):'Thu thập thêm'};
}
async function businessBoard(db,scope,day){
 const country=scope.country;
 const dates=await list(db,`SELECT DISTINCT data_day AS day FROM trending_charts WHERE country=? AND collection='top_free' AND category IN ('all','games') ORDER BY data_day DESC LIMIT 365`,country);
 const date=nicheDay(day||dates[0]?.day);
 const source=await nicheCharts(db,country,date);
 const [history,volumes]=await Promise.all([
   biHistory(db,country,date,source.current),
   list(db,`SELECT * FROM (SELECT *,row_number() OVER(PARTITION BY store,topic ORDER BY created_at DESC,id DESC) AS n FROM niche_volume WHERE country=? AND data_day=?) WHERE n=1 ORDER BY store,topic`,country,date)
 ]);
 const charts=source.current.map(c=>{
  const [d1,d7]=history.get(c.id);
  return {...c,d1:d1?.id||null,d7:d7?.id||null};
 });
 const report=await computeNiches(db,country,date,source);
 const all=source.local.map(a=>{
  const chart=charts.find(c=>c.id===a.chart_id),ref=[a.store,a.category,a.id].join('|');
  return {...a,ref,...biMove(a,chart,history.get(chart.id),date)};
 });
 const byId=new Map(all.map(x=>[x.ref,x]));
 const opportunities=[],topics=[];
 for(const t of report.items){
  const shops=t.shops.map(s=>biCompetition(t,s));
  const rows=t.apps.map(x=>{
   const a=byId.get([x.store,x.category,x.id].join('|'));a.key=t.key;
   const competition=shops.find(s=>s.store===x.store);
   const markets=source.abroad.filter(c=>c.store===x.store&&c.category===x.category).length;
   const row={...a,countries:x.countries,markets,feedback:x.feedback,competition,match:x.matched};
   return {...row,...biScore(row,competition,t.both,shops.every(s=>s.depth>0),markets)};
  }).sort(biOrder);
  topics.push(biRecommendation(t,rows));
  opportunities.push(...rows);
 }
 opportunities.sort(biOrder);
 opportunities.forEach((r,i)=>r.position=i+1);
 topics.sort((a,b)=>b.score-a.score||b.coverage-a.coverage||a.key.localeCompare(b.key));
 const moves=all.filter(x=>x.flags.length).sort((a,b)=>Number(b.burst)-Number(a.burst)||Number(b.entered)-Number(a.entered)||Math.max(b.d1||0,b.d7||0)-Math.max(a.d1||0,a.d7||0)||a.rank-b.rank||a.ref.localeCompare(b.ref));
 return {version:biVersion,guide:biGuide,country,day:date,dates,charts,positions:all.length,ranked:opportunities,topics,moves,volumes,
   weights:biWeights,descriptions:biDescriptions,withHistory:charts.filter(x=>x.d1||x.d7).length,releaseCount:all.filter(x=>x.released).length};
}
function biOrder(a,b){return b.score-a.score||b.coverage-a.coverage||a.rank-b.rank||a.ref.localeCompare(b.ref);}

