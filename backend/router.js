const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
function sourceDate(value){
  if(!value)return null;
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw problem(400,'Ngày dữ liệu không hợp lệ.');
  if(!Number.isFinite(Date.parse(value))||shiftDay(value,0)!==value)throw problem(422,'Ngày dữ liệu không tồn tại.');
  return value;
}
async function api(request,env,path,url){
 const db=env.DB;if(!db) throw problem(503,'Cơ sở dữ liệu chưa kết nối.');
 const isRead=request.method==='GET';
 if(!isRead&&request.method!=='POST')throw problem(405,'Phương thức chưa được hỗ trợ.');
 let body=Object.fromEntries(url.searchParams);
 if(!isRead){
   const origin=request.headers.get('Origin');
   if(origin&&origin!==url.origin)throw problem(403,'Nguồn yêu cầu không hợp lệ.');
   if(!request.headers.get('Content-Type')?.startsWith('application/json'))throw problem(415,'Yêu cầu cần dữ liệu JSON.');
   const limits={'/import-feed':1500000,'/review-feed':1500000,'/rival-capture':120000,'/owned-import':1500000,'/competitive-import':256000,'/visibility-import':750000};
   const text=await request.text();if(text.length>(limits[path]??16000))throw problem(413,'Yêu cầu quá lớn.');
   try{body=JSON.parse(text)}catch{throw problem(400,'JSON không hợp lệ.');}
   if(!body||typeof body!=='object'||Array.isArray(body))throw problem(400,'Yêu cầu không hợp lệ.');
 }
 const readOnly = new Set(['/factory','/factory-estimate','/factory-repos','/factory-report','/market','/evidence','/history','/countries','/plan','/reviews','/keyword','/spread','/search-app','/hunter','/project-specs','/hunter-detail','/niches','/niche-report','/idea-spec','/rival','/rival-plan','/rival-md','/builder','/builder-history','/business','/business-history','/business-report','/scanner','/money','/validation','/validation-brief','/aso-board','/aso-plan','/studio','/studio-plan','/studio-portfolio','/competitive-board','/owned','/visibility','/visibility-plan','/coverage-health','/review-audit','/products','/product-compare','/experiments','/experiment-report','/experiment-detail']);
 // Same-origin JSON form of read-only requests for clients where URL queries are unavailable.
 let reading=isRead;
 if(path==='/query'&&!isRead){
   path='/'+body.resource;
   if(!readOnly.has(path))throw problem(400,'Tài nguyên đọc không hợp lệ.');
   reading=true;
 }
 if(path.startsWith('/competitive-'))return meRoute(db,env,path,reading,body);
 if(reading&&path==='/owned')return ownedBoard(db,body);
 if(!reading&&path==='/owned-import')return importOwnedReport(db,body);
 const scope=scopeOf(body),{store,country}=scope,day=sourceDate(body.day),key=scopeKey(scope);
 if(path.startsWith('/factory'))return factoryApi(db,scope,day,body,path,reading,env);
 if(path.startsWith('/coverage-health'))return coverageHealthApi(db,scope,path,body,reading);
 if(path.startsWith('/review-audit'))return auditApi(db,scope,path,body,reading);
 if(path==='/products'||path.startsWith('/product-'))return productsApi(db,scope,path,body,reading);
 if(path.startsWith('/experiment'))return experimentApi(db,scope,day,body,path,reading);
 if(path.startsWith('/aso-'))return asoApi(db,scope,day,body,path,reading);
 if(path==='/studio'||path.startsWith('/studio-'))return studioApi(db,env,scope,path,body,reading);
 if(path==='/visibility'||path.startsWith('/visibility-'))return visibilityApi(db,env,scope,path,body,reading);
 if(reading&&path==='/validation')return validationBoard(db,country,day);
 if(!reading&&path==='/validation-refresh')return validationRefresh(db,scope,day,body);
 if(reading&&path==='/validation-brief'){
  const b=await validationBoard(db,country,day),c=b.cards.find(x=>x.key===body.key);
  if(!c)throw problem(404,'Chưa có phiếu cho ý tưởng trong ngày đã chọn.');
  return {key:c.key,day:b.day,text:validationBrief(b,c)};
 }
 if(reading&&path==='/money')return {...await moneyBoard(db,country,day),modelReady:!!(env.OPENAI_API_KEY||env.OLLAMA_URL)};
 if(!reading&&path==='/money-plan')return moneyPlan(db,env,country,day,body.mode??'rules');
 if(reading&&path==='/scanner')return scanRead(db,day,body);
 if(!reading&&path==='/scanner-save')return scanReceipt(await scanEdition(db,nicheDay(day),body,true));
 if(!reading&&path==='/scanner-spec')return scannerSpec(db,day,body);
 if(reading&&path==='/business')return businessBoard(db,scope,day);
 if(reading&&path==='/business-report')return biReport(db,scope,day,body);
 if(reading&&path==='/business-history')return biCases(db,scope,body);
 if(!reading&&path==='/business-case')return biCompute(db,scope,day,body);
 if(reading&&path==='/builder')return builderCatalog(db,scope,day,body);
 if(reading&&path==='/builder-history')return builderHistory(db,scope,body);
 if(!reading&&path==='/builder-preview')return builderPack(db,scope,day,body,false);
 if(!reading&&path==='/builder-save')return builderPack(db,scope,day,body,true);
 if(reading&&path==='/rival')return rivalReport(db,scope,day,body);
 if(reading&&path==='/rival-md')return rivalMarkdown(db,scope,day,body);
 if(reading&&path==='/rival-plan')return rivalPlan(db);
 if(!reading&&path==='/rival-capture')return captureListing(db,scope,body,day);
 if(!reading&&path==='/rival-monitor')return watchRival(db,scope,body);
 if(reading&&path==='/niche-report')return dailyIdeasMd(db,scope,body,day);
 if(reading&&path==='/niches')return publicNiches(await readBrief(db,scope,day,body.briefId));
 if(reading&&path==='/idea-spec')return nicheExport(db,scope,body,day);
 if(!reading&&path==='/daily-ideas')return storeBrief(db,scope,day);
 if(!reading&&path==='/niche-size')return volumeForNiche(db,scope,body,day);
 if(!reading&&path==='/niche-search')return probeNiche(db,scope,body,day);
 if(!reading&&path==='/save-idea-spec')return nicheExport(db,scope,body,day,true);
 if(reading&&path==='/hunter')return hunt(db,scope,day);
 if(reading&&path==='/project-specs')return storedSpecs(db,scope,body);
 if(reading&&path==='/hunter-detail')return hunterDetail(db,scope,body,day);
 if(!reading&&path==='/hunter-digest')return dailyOpportunities(db,scope,day);
 if(!reading&&path==='/review-candidates')return reviewCandidates(db,scope,day,body);
 if(!reading&&path==='/review-feed')return importReviewFeed(db,scope,body);
 if(!reading&&path==='/blueprint')return prepareBlueprint(db,scope,body,day);
 if(!reading&&path==='/freeze')return prepareBlueprint(db,scope,body,day,true);
 if(path==='/plan'&&reading)return updatesDue(db);
 if(path==='/import-feed'&&!reading)return importFeed(db,scope,body);
 if(path==='/countries'&&reading)return coverage(db,scope,day);
 if(path==='/spread'&&reading)return {items:await crossMarket(db,scope,validId(store,body.appId),day)};
 if(!reading && path==='/batch')return scanBatch(db,body);
 if(!reading && path==='/schedule')return setScheduled(db,scope,body.enabled,body.intervalDays);
 if(!reading && path==='/discover')return findOutside(db,scope,body.term);
 if(!reading && path==='/creative'){
  const id=validId(store,body.appId);
  await attributableApp(db,scope,id,body.chartId);
  return creativeDetails(scope,id);
 }
 if(!reading && path==='/assistant')return askMarket(db,scope,body,day);
 if(reading && path==='/search-app')return {app:await lookupFound(db,scope,validId(store,body.appId))};
 if(!isRead && path==='/baseline'){const saved=[];for(const item of BASELINE)saved.push(await saveSnapshot(db,item.scope,item.raw,item.captured));return {saved};}
 if(!isRead && path==='/collect')return scanChart(db,scope);
 if(!isRead && path==='/daily'){
   const outcomes=[];
   for(const s of STORES){
     try{outcomes.push({store:s,ok:true,...await scanChart(db,{store:s,country:'VN'})});}
     catch(err){outcomes.push({store:s,ok:false,message:err.message});}
   }
   return {at:now(),ok:outcomes.every(v=>v.ok),outcomes};
 }
 if(reading&&path==='/market'){
   const dataset=await market(db,scope,day);
   const [watches,tasks,runs,reports,keywords]=await Promise.all([
    list(db,'SELECT * FROM watches WHERE store=? AND country=? ORDER BY title',store,country),
    list(db,'SELECT * FROM opportunities WHERE store=? AND country=? ORDER BY updated_at DESC LIMIT 150',store,country),
    list(db,'SELECT started_at,finished_at,status,detail FROM source_runs WHERE scope=? ORDER BY started_at DESC LIMIT 8',key),
    dataset.chart?list(db,'SELECT id,provider,generated_at,content FROM ai_reports WHERE chart_id=? ORDER BY generated_at DESC',dataset.chart.id):[],
    list(db,`SELECT term,observed_at AS scanned_at FROM (
      SELECT term,term_key,observed_at,ROW_NUMBER() OVER(PARTITION BY term_key ORDER BY observed_at DESC,id DESC) n
      FROM keyword_scans WHERE store=? AND country=? AND observed_at<?)
      WHERE n=1 ORDER BY scanned_at DESC,term_key LIMIT 50`,store,country,observationCutoff(day))
   ]);
   return {...dataset,feedUrl:store==='ios'?appleFeedUrl(scope):null,watches,tasks,runs,reports:reports.map(r=>({...JSON.parse(r.content),generated:r.generated_at})),keywords,modelReady:Boolean(env.OPENAI_API_KEY||env.OLLAMA_URL)};
 }
 if(reading&&path==='/evidence')return entryAt(db,required(body.chartId,120,'mã bảng'),scope,validId(store,body.appId));
 if(reading&&path==='/history')return {rows:await historyFor(db,scope,validId(store,body.appId),day)};
 if(path==='/keyword'){
    const scan=await saveSearch(db,scope,required(body.term,120,'từ khóa'),!reading,reading?day:null);
    return {scan,rank:scan&&body.appId?rankOf(scan.rows,body.appId):null};
 }
 if(path==='/reviews'){
    const id=validId(store,body.appId);
    if(!reading)await attributableApp(db,scope,id,body.chartId);
    return {scan:await appReviews(db,scope,id,!reading,null,reading?day:null)};
 }
 if(!isRead&&path==='/watch'){
   const id=validId(store,body.appId);
   if(body.enabled===false){await sql(db,'DELETE FROM watches WHERE store=? AND country=? AND app_id=?',store,country,id).run();return {enabled:false};}
   const saved=await sql(db,'SELECT title FROM watches WHERE store=? AND country=? AND app_id=?',store,country,id).first();
   const entry=saved||await attributableApp(db,scope,id,body.chartId);
   const n=Number(body.threshold??20);
   if(!Number.isInteger(n)||n<1||n>100)throw problem(422,'Ngưỡng phải là số nguyên từ 1 đến 100.');
   await sql(db,`INSERT INTO watches VALUES(?,?,?,?,?) ON CONFLICT(store,country,app_id) DO UPDATE SET threshold=excluded.threshold,title=excluded.title`,store,country,id,entry.title,n).run();
   return {enabled:true,threshold:n};
 }
 if(!isRead&&path==='/opportunity')return writeTask(db,scope,body);
 if(!isRead&&path==='/report')return generateReport(db,env,await market(db,scope,day),body.mode==='llm'?'llm':'rules');
 throw problem(404,'Đường dẫn không tồn tại.');
}
const service={
 async fetch(request,env){
  const url=new URL(request.url),path=url.pathname;
  if(path==='/api/health')return json({service:'TAKI App Intelligence',version:'3.0.1',storage:!!env.DB});
  if(path==='/mcp')return mcpRequest(request,env);
  if(path.startsWith('/api/')){
    try{return json(await api(request,env,path.slice(4),url));}
    catch(err){return json({error:err.status?err.message:'Tác vụ chưa hoàn tất. Kiểm tra kết nối cơ sở dữ liệu và thử lại.'},err.status||500);}
  }
  if(request.method!=='GET'&&request.method!=='HEAD')return new Response(null,{status:405});
  const handoff=path.match(/^\/factory\/([a-f0-9]{64})\.zip$/);
  if(handoff){
   const row=await sql(env.DB,'SELECT files,day,idea FROM factory_projects WHERE id=?',handoff[1]).first();
   if(!row)return json({error:'Không tìm thấy dự án.'},404);
   return new Response(request.method==='HEAD'?null:createBuildZip(JSON.parse(row.files)),{headers:{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="TAKI_'+row.idea+'_'+row.day+'.zip"','Cache-Control':'private, no-store'}});
  }
  const valPath=path.match(/^\/validation\/([A-Z]{2})\/(\d{4}-\d{2}-\d{2})\/([a-z0-9_-]+)\.html$/);
  if(valPath){
   try{
    const b=await validationBoard(env.DB,scopeOf({country:valPath[1]}).country,sourceDate(valPath[2]));
    const cards=valPath[3]==='week'?b.cards.slice(0,3):b.cards.filter(c=>c.key===valPath[3]);
    if(!cards.length)throw problem(404,'Chưa có phiếu trong phạm vi này.');
    return new Response(request.method==='HEAD'?null:validationPrint(b,cards),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'" }});
   }catch(err){return json({error:err.status?err.message:'Không thể đọc phiếu kiểm chứng.'},err.status||500);}
  }
  const moneyPath=path.match(/^\/money\/([A-Z]{2})\/(\d{4}-\d{2}-\d{2})\.zip$/);
  if(moneyPath){
   try{
    const country=scopeOf({country:moneyPath[1]}).country;
    const b=await moneyBoard(env.DB,country,sourceDate(moneyPath[2]));
    if(!b.charts.length&&!b.themes.length)throw problem(404,'Chưa có dữ liệu cho báo cáo.');
    const files=moneyFiles(b,Number(url.searchParams.get('rate')??b.rate));
    return new Response(request.method==='HEAD'?null:createBuildZip(files),{headers:{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="TAKI_Money_Radar_'+country+'_'+b.day+'.zip"','Cache-Control':'private, no-store'}});
   }catch(err){return json({error:err.status?err.message:'Không thể xuất Money Radar.'},err.status||500);}
  }
  const scanPath=path.match(/^\/scanner\/([0-9a-f]{64})\.zip$/);
  if(scanPath){
   try{
    const r=await scanEdition(env.DB,null,{edition:scanPath[1]});
    return new Response(request.method==='HEAD'?null:createBuildZip(scannerFiles(r)),{headers:{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="TAKI_CEO_'+r.day+'.zip"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
   }catch(err){return json({error:err.status?err.message:'Không thể xuất báo cáo điều hành.'},err.status||500);}
  }
  const businessPath=path.match(/^\/business\/([A-Z]{2})\/(\d{4}-\d{2}-\d{2})\.zip$/);
  if(businessPath){
   try{
    const report=await biReport(env.DB,scopeOf({country:businessPath[1]}),businessPath[2]);
    return new Response(request.method==='HEAD'?null:createBuildZip(report.files),{headers:{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="TAKI_BI_'+report.country+'_'+report.day+'.zip"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
   }catch(err){return json({error:err.status?err.message:'Không thể xuất báo cáo.'},err.status||500);}
  }
  const packPath=path.match(/^\/packs\/([a-f0-9]{64})\.zip$/);
  if(packPath){
    const row=await sql(env.DB,'SELECT contents,data_day,niche FROM builder_packs WHERE id=?',packPath[1]).first();
    if(!row)return json({error:'Không tìm thấy bộ đặc tả.'},404);
    return new Response(request.method==='HEAD'?null:createBuildZip(JSON.parse(row.contents).files),{headers:{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="TAKI_'+row.niche+'_'+row.data_day+'.zip"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
  }
  if(path==='/source.zip')return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(SOURCE_ZIP),c=>c.charCodeAt(0)),{headers:{'Content-Type':'application/zip','Content-Disposition':'attachment; filename="TAKI_App_Intelligence_v3.0.1.zip"','Cache-Control':'no-store'}});
  const asset=Object.hasOwn(assets,path)?assets[path]:null;
  if(!asset)return new Response('Not found',{status:404});
  return new Response(request.method==='HEAD'?null:asset.body,{headers:{'Content-Type':asset.type,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
 }
};
export {scopeKey,sourceLabel,cleanRows};
export default service;
