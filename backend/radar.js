async function movementBoard(db, country, day, category, collection) {
 const args=[country,category,collection,day,previousDay(day),shiftDay(day,-7)];
 const heads=await list(db,'SELECT * FROM (SELECT id,store,data_day day,source,coalesce(verified_depth,depth) depth,row_number() OVER(PARTITION BY store,data_day ORDER BY COALESCE(source_updated,observed_at) DESC,observed_at DESC,id DESC) n FROM trending_charts WHERE country=? AND category=? AND collection=? AND data_day IN (?,?,?)) WHERE n=1 ORDER BY store,day',...args);
 const latest=heads.filter(h=>h.day===day);
 const refRows=await list(db,'SELECT chart_id,rank,app_id id,title name,publisher,image,released FROM trending_chart_entries WHERE chart_id IN (SELECT value FROM json_each(?)) ORDER BY rank,app_id',JSON.stringify(heads.map(h=>h.id)));
 const ranks=new Map(refRows.map(r=>[r.chart_id+'/'+r.id,r.rank]));
 const output=[],groups=new Map();
 for(const h of latest) {
  const comparison=n=>heads.find(p=>p.store===h.store&&p.source===h.source&&p.day===shiftDay(day,-n));
  const previous=comparison(1),week=comparison(7);
  for(const row of refRows.filter(r=>r.chart_id===h.id)) {
   const before=previous?ranks.get(previous.id+'/'+row.id):null;
   const lastWeek=week?ranks.get(week.id+'/'+row.id):null;
   const age=row.released?Math.round((Date.parse(day)-Date.parse(row.released))/86400000):null;
   const app={...row,store:h.store,day,category,collection,source:h.source,
    url:storePage({store:h.store,country},row.id),
    topic:matchTopic(row.name,category)?.key||null,
    delta:before?before-row.rank:null,week:lastWeek?lastWeek-row.rank:null,
    entered:!!previous&&!before&&row.rank<=Math.min(h.depth,previous.depth),
    fresh:age!==null&&age>=0&&age<30,age,
    previous:previous?.id||null,weekChart:week?.id||null};
   output.push(app);
   if(!row.publisher)continue;
   const groupKey=h.store+'|'+row.publisher.trim().toLowerCase();
   const group=groups.get(groupKey)||{store:h.store,name:row.publisher,apps:[],top:0};
   group.apps.push({name:app.name,id:app.id,rank:app.rank,url:app.url});
   if(app.rank<=50)group.top++;
   groups.set(groupKey,group);
  }
 }
 const publishers=[...groups.values()].filter(g=>g.apps.length>=2&&g.top).sort((a,b)=>b.top-a.top||b.apps.length-a.apps.length||a.name.localeCompare(b.name));
 return {heads:latest,apps:output.sort((a,b)=>a.rank-b.rank||a.store.localeCompare(b.store)),publishers,
  dated:output.filter(a=>Number.isFinite(a.age)&&a.age>=0).length,
  rising:output.filter(a=>a.delta>=10||a.week>=20).length,newReleases:output.filter(a=>a.fresh).length,
  compared:output.filter(a=>a.delta!==null).length};
}

async function mineReviews(db,country,day,apps) {
 const refs=[...new Set(apps.map(buildRef))];
 const scans=await list(db,'SELECT * FROM (SELECT id,store,app_id,result_json,observed_at,ROW_NUMBER() OVER(PARTITION BY store,app_id ORDER BY observed_at DESC,id DESC) n FROM review_scans WHERE country=? AND observed_at>=? AND observed_at<? AND store||\'|\'||app_id IN (SELECT value FROM json_each(?))) WHERE n=1 ORDER BY store,app_id',country,localMidnight(shiftDay(day,-29)),localMidnight(shiftDay(day,1)),JSON.stringify(refs));
 const decisions=await auditIndex(db,country,refs);
 const topics=new Map();
 const lookup=new Map(apps.map(a=>[buildRef(a),a]));
 let total=0,low=0;
 for(const scan of scans){
  const app=lookup.get(scan.store+'|'+scan.app_id);
  const seen=new Set();
  for(const r of JSON.parse(scan.result_json)){
   const date=Date.parse(r.at);
   if(!Number.isFinite(date)||date>=Date.parse(localMidnight(shiftDay(day,1)))||date<Date.parse(localMidnight(shiftDay(day,-179))))continue;
   if(!r.id||seen.has(String(r.id))||!r.text||!Number.isInteger(r.stars)||r.stars<1||r.stars>5)continue;
   seen.add(String(r.id));total++;
   if(r.stars>2)continue;
   low++;
   const key=app.topic||'';
   const quote=auditApply(validationQuote({...app,ref:buildRef(app),title:app.name},scan,r,key,country),key,decisions);
   const topic=topics.get(quote.topic)||{label:quote.topic,count:0,ids:new Set(),publishers:new Set(),examples:[],aligned:0};
   topic.count++;
   if(quote.aligned)topic.aligned++;
   topic.ids.add(quote.ref);
   if(app.publisher)topic.publishers.add(app.publisher);
   if(topic.examples.length<3)topic.examples.push({title:app.name,reviewId:r.id,text:quote.text.slice(0,220),stars:r.stars,url:quote.url,scan:scan.id});
   topics.set(topic.label,topic);
  }
 }
 return {total,low,sampled:scans.length,available:refs.length,topics:[...topics.values()].map(({ids,publishers,...t})=>({...t,apps:ids.size,publishers:publishers.size})).sort((a,b)=>b.publishers-a.publishers||b.count-a.count)};
}

async function factoryBoard(db,scope,requested,env) {
 const country=scope.country;
 const dates=await list(db,'SELECT DISTINCT data_day day FROM trending_charts WHERE country=? ORDER BY day DESC LIMIT 365',country);
 const day=nicheDay(requested||dates[0]?.day);
 const [niches,validation,radar,projects,archive,estimates,links]=await Promise.all([
  computeNiches(db,country,day),validationBoard(db,country,day),
  movementBoard(db,country,day,scope.category,scope.collection),
  list(db,'SELECT id,title,idea,day,created FROM factory_projects WHERE country=? AND day<=? ORDER BY created DESC LIMIT 40',country,day),
  list(db,'SELECT id,created,day FROM factory_editions WHERE country=? AND day<=? ORDER BY created DESC LIMIT 40',country,day),
  list(db,'SELECT id,day,created,app_id,store,json_extract(body,\'$.title\') title FROM factory_estimates WHERE country=? AND day<=? ORDER BY created DESC LIMIT 30',country,day),
  list(db,'SELECT count(*) total FROM product_links WHERE revoked_at IS NULL')
 ]);
 const reviews=await mineReviews(db,country,day,radar.apps);
 const ideas=niches.items.map(t=>{
  const v=validation.cards.find(c=>c.key===t.key);
  const signal=v?.issues.find(i=>i.aligned);
  const effort=moneyEfforts[moneyTopicMap.get(t.key)?.effort||'media'];
  const evidence=v?.evidenceScore??null;
  const score=Math.round(0.65*t.score+0.25*(evidence||0)+0.10*(v?.marketScore||0));
  const refs=t.apps.slice(0,5).map(a=>({store:a.store,id:a.id,name:a.name,rank:a.rank,image:a.image,chart:a.chart_id,publisher:a.publisher,url:storePage({store:a.store,country},a.id)}));
  const different=signal?'Ưu tiên khắc phục nhóm phản ánh “'+signal.label+'”. '+t.promise:t.promise;
  return {key:t.key,name:t.name,label:t.label,audience:t.audience,goal:t.goal,price:t.price,category:t.category,
   score,market:t.score,coverage:t.coverage,evidence,commercial:v?.marketScore??null,rare:t.rare,eligible:t.eligible,
   apps:t.apps.length,markets:t.places.length,shops:t.shops,days:effort.days,effort:effort.label,matched:v?.aligned??0,sample:v?.sample??0,
   attempts:v?.experimentResults||null,refs,different,action:v?.action||'Mời 5 người dùng mục tiêu thực hiện tác vụ và đo số người tự hoàn thành.',
   gap:v?.gaps?.[0]||(!t.both?'Cần kiểm tra thêm kho còn lại.':null),
   task:t.term,issues:signal?{label:signal.label,aligned:signal.aligned,publishers:signal.publishers}:null};
 }).sort((a,b)=>b.score-a.score||b.coverage-a.coverage||a.key.localeCompare(b.key));
 return {day,country,dates,ideas,radar,reviews,projects,archive,estimates,linked:links[0].total,
  local:!!env.LOCAL,ai:env.OLLAMA_URL?'Ollama':env.OPENAI_API_KEY?'OpenAI':null,telegram:!!(env.TAKI_TELEGRAM_TOKEN&&env.TAKI_TELEGRAM_CHAT_ID)};
}
