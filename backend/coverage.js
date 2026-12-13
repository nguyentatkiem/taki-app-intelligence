function defaultPlan(){
 const plan=[];
 for(const country of Object.keys(regions)){
   for(const store of STORES) plan.push(scopeOf({store,country}));
 }
 for(const store of STORES){
   for(const category of ['all','games']){
     for(const collection of Object.keys(collections)){
       if(category==='all'&&collection==='top_free')continue;
       plan.push(scopeOf({store,country:'VN',category,collection}));
     }
   }
 }
 return plan;
}
async function readPlan(db){
 const scopes=new Map(defaultPlan().map(s=>[scopeKey(s),s]));
 const changes=await list(db,'SELECT * FROM scan_settings ORDER BY scope');
 for(const row of changes){
   if(row.enabled)scopes.set(row.scope,scopeOf(row));
   else scopes.delete(row.scope);
 }
 return [...scopes.values()];
}
async function setScheduled(db,scope,enabled,intervalDays=1){
 if(![1,2,7].includes(intervalDays))throw problem(422,'Chọn chu kỳ 1, 2 hoặc 7 ngày.');
 if(typeof enabled!=='boolean')throw problem(400,'Trạng thái không hợp lệ.');
 await sql(db,`INSERT INTO scan_settings(scope,store,country,collection,category,enabled,changed_at,interval_days)
  VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(scope) DO UPDATE SET enabled=excluded.enabled,changed_at=excluded.changed_at,interval_days=excluded.interval_days`,
  scopeKey(scope),...scopeFields(scope),Number(enabled),now(),intervalDays).run();
 return {scope,enabled,intervalDays};
}
async function coverage(db,scope,day=null){
 const [plan,batches]=await Promise.all([readPlan(db),list(db,`WITH newest AS (
  SELECT id,store,country,collection,category,data_day,observed_at,COALESCE(verified_depth,depth) AS depth,
   ROW_NUMBER() OVER(PARTITION BY country ORDER BY data_day DESC,COALESCE(source_updated,observed_at) DESC,observed_at DESC,id DESC) AS ord
  FROM trending_charts WHERE store=? AND collection=? AND category=? AND (? IS NULL OR data_day=?))
  SELECT n.*,e.title AS leader,e.app_id AS app_id,e.image AS image FROM newest n JOIN trending_chart_entries e
  ON e.chart_id=n.id AND e.rank=1 WHERE ord=1`,scope.store,scope.collection,scope.category,day,day)]);
 const lookup=new Map(batches.map(x=>[x.country,x]));
 const included=new Set(plan.map(scopeKey));
 const setting=await sql(db,'SELECT interval_days FROM scan_settings WHERE scope=?',scopeKey(scope)).first();
 return {intervalDays:setting?.interval_days||1,planCount:plan.length,scheduled:included.has(scopeKey(scope)),items:Object.keys(regions).map(country=>({
  country,enabled:included.has(scopeKey({...scope,country})),latest:lookup.get(country)||null
 }))};
}
async function scanBatch(db,body){
 if(!Array.isArray(body.items)||body.items.length<1||body.items.length>6)throw problem(400,'Mỗi lượt gồm 1–6 bảng.');
 const unique=new Map(body.items.map(v=>[scopeKey(v),scopeOf(v)]));
 const outcomes=[];
 const visit=async scope=>{
   try{
     const record=await scanChart(db,scope);
     const head=await findHead(db,scope);
     if(!head)throw problem(500,'Chưa đọc lại được bảng đã ghi.');
     return {...scope,ok:true,...record,readback:head.id,latestDay:head.data_day};
   }catch(err){return {...scope,ok:false,message:err.status?err.message:'Cần thử lại bảng này.'};}
 };
 const jobs=[...unique.values()];
 for(let i=0;i<jobs.length;i+=3)outcomes.push(...await Promise.all(jobs.slice(i,i+3).map(visit)));
 return {at:now(),ok:outcomes.every(item=>item.ok),outcomes};
}
async function crossMarket(db,scope,id,day){
 return list(db,`WITH latest AS (
 SELECT id, country,data_day,coalesce(verified_depth,depth) AS size,
 ROW_NUMBER() OVER(PARTITION BY country ORDER BY data_day DESC,COALESCE(source_updated,observed_at) DESC,observed_at DESC,id DESC) AS ord
 FROM trending_charts WHERE store=? AND category=? AND collection=? AND data_day<=?)
 SELECT latest.id AS chartId, latest.country,latest.data_day AS day,latest.size,e.rank,e.title
 FROM latest LEFT JOIN trending_chart_entries e ON latest.id=e.chart_id AND e.app_id=?
 WHERE latest.ord=1 ORDER BY e.rank IS NULL,e.rank,latest.country`,scope.store,scope.category,scope.collection,day||'9999-12-31',id);
}
async function findOutside(db,scope,text){
 const term=required(text,120,'tên ứng dụng');
 const scan=await saveSearch(db,scope,term,true);
 const head=await findHead(db,scope);
 const saved=head?await entries(db,head.id):[];
 const byId=new Map(saved.map(a=>[a.id,a]));
 const results=scan.rows.map(row=>({
  id:row.id,name:row.name,keywordRank:row.rank,chartRank:byId.get(row.id)?.rank??null
 }));
 if(results.length)await sql(db,`INSERT INTO found_apps(store,country,app_id,title,info,captured)
  SELECT ?,?,value->>'id',value->>'name',value,? FROM json_each(?) WHERE 1
  ON CONFLICT(store,country,app_id) DO UPDATE SET title=excluded.title,info=excluded.info,captured=excluded.captured`,
  scope.store,scope.country,scan.observed_at,JSON.stringify(results)).run();
 return {term,scanned:scan.observed_at,chart:head,results};
}
async function lookupFound(db,scope,id){
 return sql(db,'SELECT title,app_id AS id,captured FROM found_apps WHERE store=? AND country=? AND app_id=?',scope.store,scope.country,id).first();
}
async function attributableApp(db,scope,id,chartId){
 if(chartId)return entryAt(db,chartId,scope,id);
 const found=await lookupFound(db,scope,id);
 if(!found)throw problem(422,'Hãy tìm ứng dụng hoặc chọn ứng dụng trong bảng.');
 return found;
}

async function creativeDetails(scope,id){
 const country=scope.country.toLowerCase();
 if(scope.store==='ios'){
   const query=new URLSearchParams({id,country});
   const data=JSON.parse(await fetchSource('https://itunes.apple.com/lookup?'+query));
   const app=data.results?.find(item=>String(item.trackId)===id);
   if(!app)throw problem(404,'Chưa có hồ sơ trong thị trường đã chọn.');
   return {captured:now(),title:app.trackName,price:app.formattedPrice||null,version:app.version,updated:app.currentVersionReleaseDate,
     assets:(app.screenshotUrls?.length?app.screenshotUrls:app.ipadScreenshotUrls||[]).slice(0,10).map(officialIcon).filter(Boolean)};
 }
 const query=new URLSearchParams({id,hl:COUNTRIES[scope.country],gl:country});
 const html=await fetchSource('https://play.google.com/store/apps/details?'+query);
 for(const chunk of html.match(/>AF_initDataCallback[\s\S]*?<\/script/g)||[]){
   if(!/key:\s*'ds:5'/.test(chunk))continue;
   const match=chunk.match(/data:([\s\S]*?),\s*sideChannel:\s*\{\}\}\);<\//);
   if(!match)break;
   const record=JSON.parse(match[1])?.[1]?.[2];
   if(!record?.[0]?.[0])break;
   const stamp=record[145]?.[0]?.[1]?.[0];
   return {title:record[0][0],captured:now(),updated:typeof stamp==='number'?new Date(stamp*1000).toISOString():null,
    iap:record[19]?.[0]||null,ads:record[48]?true:null,version:record[140]?.[0]?.[0]?.[0]||null,
    assets:(record[78]?.[0]||[]).slice(0,10).map(item=>officialIcon(item?.[3]?.[2])).filter(Boolean)};
 }
 throw problem(502,'Google Play chưa trả hồ sơ có thể xác minh.');
}

