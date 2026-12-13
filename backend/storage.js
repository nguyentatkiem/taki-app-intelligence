function sql(db,statement,...params) {return db.prepare(statement).bind(...params);}
async function list(db,statement,...params){return (await sql(db,statement,...params).all()).results;}
async function hash(value){
  const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
}
const now=()=>new Date().toISOString();
const dimensions='store=? AND country=? AND collection=? AND category=?';
async function findHead(db,scope,day) {
 const statement='SELECT * FROM trending_charts WHERE '+dimensions+(day?' AND data_day=?':'')+' ORDER BY data_day DESC,COALESCE(source_updated,observed_at) DESC,observed_at DESC,id DESC LIMIT 1';
 const row=await sql(db,statement,...scopeFields(scope),...(day?[day]:[])).first();
 if(row) row.depth=row.verified_depth??row.depth;
 return row;
}
async function entries(db,id){
  return list(db,'SELECT app_id AS id,rank,title AS name,publisher,image,genre,rating,released FROM trending_chart_entries WHERE chart_id=? ORDER BY rank',id);
}
// AppStoreCat chart and entry tables, adapted to D1 and versioned per observed day.
async function saveSnapshot(db,scope,raw,captured,ingestion='direct'){
  const stamp=raw.updated || captured,day=observedDay(stamp);
  if(Date.parse(stamp)>Date.parse(captured)+3600e3)throw problem(502,'Ngày nguồn nằm trong tương lai.');
  const digest=await hash(JSON.stringify([scopeKey(scope),raw.rows]));
  const id=[scope.store,scope.country,day,digest.slice(0,24)].join('_');
  // Original v1 column has a CHECK up to 100. Keep its value compatible with old readers.
  const upsert=sql(db,`INSERT INTO trending_charts(id,store,country,collection,category,data_day,observed_at,source_updated,source,depth,verified_depth,digest,ingestion)
     VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`,id,...scopeFields(scope),day,captured,raw.updated,sourceLabel(scope),
      Math.min(100,raw.rows.length),raw.rows.length,digest,ingestion);
  const insertRows=sql(db,`INSERT INTO trending_chart_entries(chart_id,rank,app_id,title,publisher,image,genre,rating,released)
    SELECT ?,value->>'rank',value->>'id',value->>'name',value->>'publisher',value->>'image',value->>'genre',value->>'rating',value->>'released' FROM json_each(?) WHERE 1
    ON CONFLICT(chart_id,rank) DO NOTHING`,id,JSON.stringify(raw.rows));
  await db.batch([upsert,insertRows]);return {id,day,count:raw.rows.length};
}
async function scanChart(db,scope){
  const started=now(),key=scopeKey(scope);
  // One successful collection per scope per Vietnam day; GET routes only read snapshots.
  const last=await sql(db,"SELECT * FROM source_runs WHERE scope=? AND status IN ('ok','imported') AND started_at>=? ORDER BY started_at DESC LIMIT 1",key,new Date(Date.parse(observedDay(started)+'T00:00:00+07:00')).toISOString()).first();
  if(last){const head=await findHead(db,scope);if(head && head.data_day===observedDay(started) && (head.verified_depth!=null||head.depth>=requestedDepth(scope)))return {id:head.id,day:head.data_day,count:head.depth,cached:true};}
  const token=crypto.randomUUID();
  const result=await sql(db,`INSERT INTO source_runs(id,scope,started_at,status) SELECT ?,?,?,'running'
    WHERE NOT EXISTS(SELECT 1 FROM source_runs WHERE scope=? AND status='running' AND started_at>?)`,token,key,started,key,new Date(Date.now()-90e3).toISOString()).run();
  if(!result.meta.changes)throw problem(409,'Đã có lượt lấy bảng đang chạy.');
  try{
    const raw=await chartSource(scope);
    if(raw.updated){
      const saved=await findHead(db,scope,observedDay(raw.updated));
      if(saved?.source_updated && Date.parse(saved.source_updated)>Date.parse(raw.updated))
        throw problem(409,'Đã lưu phiên bản mới hơn cho cùng ngày. Giữ bảng mới nhất.');
    }
    const write=await saveSnapshot(db,scope,raw,now());
    await sql(db,"UPDATE source_runs SET status='ok',finished_at=?,detail=? WHERE id=?",now(),write.id,token).run();
    return write;
  }catch(err){
    const msg=err.status?err.message:'Phản hồi nguồn không đọc được.';
    await sql(db,"UPDATE source_runs SET status='error',finished_at=?,detail=? WHERE id=?",now(),msg,token).run();
    throw problem(err.status||502,msg);
  }
}
// Port of Game_rank_Reporter/analyzer.py. Movement requires adjacent local data dates.
function compareCharts(current,before){
  const prior=new Map(before.map(a=>[a.id,a]));
  const latest=new Set(current.map(a=>a.id));
  const depth=Math.min(current.length,before.length);
  const rows=current.map(a=>{
    const previous=prior.get(a.id)?.rank??null;
    return {...a,previous,delta:previous===null?null:previous-a.rank,entered:before.length>0&&a.rank<=depth&&previous===null};
  });
  return {rows,exits:before.filter(a=>a.rank<=depth&&!latest.has(a.id))};
}
async function market(db,scope,day){
  const dates=await list(db,`SELECT data_day AS day,COUNT(*) AS revisions FROM trending_charts WHERE ${dimensions} GROUP BY data_day ORDER BY data_day DESC LIMIT 365`,...scopeFields(scope));
  const chart=await findHead(db,scope,day);
  const base={scope,dates,chart:null,prior:null,rows:[],exits:[]};
  if(!chart)return base;
  const candidate=await findHead(db,scope,previousDay(chart.data_day));
  const prior=candidate?.source===chart.source?candidate:null;
  const [current,before]=await Promise.all([entries(db,chart.id),prior?entries(db,prior.id):[]]);
  return {...base,chart,prior,...compareCharts(current,before)};
}
async function historyFor(db,scope,id,until){
  return list(db,`WITH ranked AS (SELECT *,ROW_NUMBER() OVER(PARTITION BY data_day ORDER BY COALESCE(source_updated,observed_at) DESC,observed_at DESC,id DESC) AS revision FROM trending_charts WHERE ${dimensions} AND data_day<=?)
    SELECT c.data_day AS day,c.id AS chart_id,COALESCE(c.verified_depth,c.depth) AS depth,e.rank FROM ranked c LEFT JOIN trending_chart_entries e ON e.chart_id=c.id AND e.app_id=?
    WHERE revision=1 ORDER BY c.data_day DESC LIMIT 365`,...scopeFields(scope),until||'9999-12-31',id);
}
// YYYY-MM-DD is a Vietnamese calendar date. The next local midnight is exclusive.
function observationCutoff(day){
  return day?localMidnight(shiftDay(day,1)):'9999-12-31T23:59:59.999Z';
}
async function saveSearch(db,scope,term,job,until=null){
  const key=term.normalize('NFC').trim().replace(/\s+/g,' ').toLocaleLowerCase();
  if(key.length<1||key.length>120)throw problem(422,'Từ khóa cần từ 1 đến 120 ký tự.');
  const query='SELECT * FROM keyword_scans WHERE store=? AND country=? AND term_key=? AND observed_at<? ORDER BY observed_at DESC,id DESC LIMIT 1';
  const args=[scope.store,scope.country,key,observationCutoff(until)];
  let record=await sql(db,query,...args).first();
  if(job && (!record||Date.now()-Date.parse(record.observed_at)>12*3600e3)){
    const result=await asoGuardSource(db,scope,observedDay(now()),'scan',key,()=>fetchKeyword(scope,key));
    const id=crypto.randomUUID();
    await sql(db,'INSERT INTO keyword_scans VALUES(?,?,?,?,?,?,?)',id,scope.store,scope.country,term.trim(),key,now(),JSON.stringify(result)).run();
    record=await sql(db,query,...args).first();
  }
  if(!record)return null;
  const {result_json,...meta}=record;return {...meta,rows:JSON.parse(result_json)};
}
async function appReviews(db,scope,id,refresh,imported=null,until=null){
  const query='SELECT * FROM review_scans WHERE store=? AND country=? AND app_id=? AND observed_at<? ORDER BY observed_at DESC,id DESC LIMIT 1';
  const args=[scope.store,scope.country,id,observationCutoff(until)];
  let record=await sql(db,query,...args).first();
  if(refresh && (!record||Date.now()-Date.parse(record.observed_at)>12*3600e3)){
    const fresh=(imported||await fetchReviews(scope,id)).map(r=>({...r,topic:classify(r.text)}));
    await sql(db,'INSERT INTO review_scans VALUES(?,?,?,?,?,?)',crypto.randomUUID(),scope.store,scope.country,id,now(),JSON.stringify(fresh)).run();
    record=await sql(db,query,...args).first();
  }
  if(!record)return null;
  const {result_json,...meta}=record;return {...meta,rows:JSON.parse(result_json)};
}
function required(value,limit,field){
  const s=typeof value==='string'?value.trim():'';if(!s||s.length>limit)throw problem(422,'Kiểm tra trường '+field+' (tối đa '+limit+' ký tự).');return s;
}
async function entryAt(db,chartId,scope,id){
  const row=await sql(db,`SELECT e.title,e.rank,c.data_day FROM trending_chart_entries e JOIN trending_charts c ON c.id=e.chart_id
    WHERE c.id=? AND c.store=? AND c.country=? AND e.app_id=?`,chartId,scope.store,scope.country,id).first();
  if(!row)throw problem(422,'Bằng chứng không khớp ứng dụng và bảng nguồn.');return row;
}
async function writeTask(db,scope,body){
 const id=validId(scope.store,body.appId),chartId=required(body.chartId,120,'mã bảng');
 await entryAt(db,chartId,scope,id);
 const fields=['title','hypothesis','owner','due','measure','stop_rule','status'].map(k=>required(body[k],k==='title'?160:600,k));
 const [, , ,due,,,status]=fields, conclusion=String(body.conclusion||'').trim().slice(0,1200);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(due)||!Number.isFinite(Date.parse(due))||!['draft','testing','closed'].includes(status)||(status==='closed'&&!conclusion))throw problem(422,'Kiểm tra hạn, trạng thái và kết quả thử.');
 const taskId=body.taskId||crypto.randomUUID();
 if(body.taskId){
  const r=await sql(db,`UPDATE opportunities SET title=?,hypothesis=?,owner=?,due=?,measure=?,stop_rule=?,status=?,conclusion=?,revision=revision+1,updated_at=?
    WHERE id=? AND store=? AND country=? AND app_id=? AND chart_id=? AND revision=?`,...fields,conclusion,now(),taskId,scope.store,scope.country,id,chartId,Number(body.revision)||0).run();
  if(!r.meta.changes)throw problem(409,'Hồ sơ đã thay đổi. Tải lại để xem bản mới.');
 }else await sql(db,'INSERT INTO opportunities VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',taskId,scope.store,scope.country,id,chartId,...fields,conclusion,1,now()).run();
 return {taskId};
}
