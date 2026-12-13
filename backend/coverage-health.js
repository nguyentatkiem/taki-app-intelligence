// The scheduler records what actually fell due before collection. Existing charts
// retain their original source date even when imported from an archived feed.
async function coverageRecordPlan(db){
 const plan=await updatesDue(db);
 const stamp=now();
 if(observedDay(stamp)!==plan.day)throw problem(409,'Lịch đã đổi ngày. Hãy đọc lại kế hoạch.');
 const items=plan.items.map(s=>({...s,key:scopeKey(s)}));
 await db.batch([
  sql(db,'INSERT OR IGNORE INTO coverage_plan_days(day,recorded_at) VALUES(?,?)',plan.day,stamp),
  sql(db,`INSERT OR IGNORE INTO coverage_due_scopes(day,scope,store,country,collection,category)
    SELECT ?,value->>'key',value->>'store',value->>'country',value->>'collection',value->>'category' FROM json_each(?)`,
    plan.day,JSON.stringify(items))
 ]);
 return plan;
}

function coverageRetryPolicy(run,stamp){
 if(!run)return {allowed:true};
 const age=Date.parse(stamp)-Date.parse(run.finished_at||run.started_at);
 if(run.status==='running'&&age<90e3)return {allowed:false,reason:'Đang quét'};
 if(run.status==='error'&&/HTTP (?:401|403|429)\b/.test(run.detail||''))return {allowed:false,reason:'Nguồn từ chối hoặc giới hạn lượt quét hôm nay'};
 if(age<10*60000&&run.status!=='running')return {allowed:false,reason:'Chờ 10 phút sau lần lấy trước'};
 return {allowed:true};
}

async function coverageRetry(db,scope,requestedDay){
 const stamp=now(),today=observedDay(stamp),key=scopeKey(scope);
 if(requestedDay!==today)throw problem(422,'Lượt quét trực tiếp chỉ dành cho ngày hôm nay.');
 const saved=await findHead(db,scope,today);
 if(saved)return {day:today,requestedDay:today,cached:true,id:saved.id,matched:true};
 const plan=await updatesDue(db);
 if(!plan.items.some(s=>scopeKey(s)===key))throw problem(409,'Bảng chưa đến lịch hoặc lịch đã tắt.');
 const run=await sql(db,'SELECT * FROM source_runs WHERE scope=? AND started_at>=? ORDER BY started_at DESC,id DESC LIMIT 1',key,localMidnight(today)).first();
 const permission=coverageRetryPolicy(run,stamp);
 if(!permission.allowed)throw problem(409,permission.reason);
 const result=await scanChart(db,scope);
 return {...result,requestedDay:today,matched:result.day===today};
}

async function coverageHealthBoard(db,scope,span){
 if(![7,30,90].includes(span))throw problem(422,'Khoảng theo dõi phải là 7, 30 hoặc 90 ngày.');
 const stamp=now(),today=observedDay(stamp),start=shiftDay(today,1-span),key=scopeKey(scope);
 const [schedule,due,settings,charts,expectations,runs,journals,firstLog,chartDays,plannedDays]=await Promise.all([
  readPlan(db),updatesDue(db),
  list(db,'SELECT scope,interval_days FROM scan_settings WHERE enabled=1'),
  list(db,`SELECT store,country,collection,category,MAX(data_day) AS latest,
    COUNT(DISTINCT CASE WHEN data_day>=? THEN data_day END) AS days7,
    COUNT(DISTINCT CASE WHEN data_day>=? THEN data_day END) AS days30,
    COUNT(DISTINCT CASE WHEN data_day>=? THEN data_day END) AS days90
    FROM trending_charts WHERE data_day<=? GROUP BY store,country,collection,category`,
    shiftDay(today,-6),shiftDay(today,-29),shiftDay(today,-89),today),
  list(db,`SELECT p.scope,p.store,p.country,p.collection,p.category,COUNT(*) AS scheduled,
    SUM(CASE WHEN NOT EXISTS (SELECT 1 FROM trending_charts c WHERE c.store=p.store AND c.country=p.country
    AND c.category=p.category AND c.collection=p.collection AND c.data_day=p.day) THEN 1 ELSE 0 END) AS missing
    FROM coverage_due_scopes p WHERE p.day>=? AND p.day<=? GROUP BY p.scope`,start,today),
  list(db,`WITH recent AS (SELECT scope,status,detail,started_at,finished_at,ROW_NUMBER() OVER
    (PARTITION BY scope ORDER BY started_at DESC,id DESC) AS seq FROM source_runs WHERE started_at>=?)
    SELECT scope,status,detail,started_at,finished_at FROM recent WHERE seq=1`,localMidnight(today)),
  list(db,'SELECT day FROM coverage_plan_days WHERE day>=? AND day<=? ORDER BY day',start,today),
  sql(db,'SELECT MIN(day) AS day FROM coverage_plan_days').first(),
  list(db,`WITH ranked AS (SELECT data_day AS day,id,source,observed_at,COALESCE(verified_depth,depth) AS depth,
    ROW_NUMBER() OVER (PARTITION BY data_day ORDER BY COALESCE(source_updated,observed_at) DESC,observed_at DESC,id DESC) AS latest
    FROM trending_charts WHERE ${dimensions} AND data_day>=? AND data_day<=?) SELECT * FROM ranked WHERE latest=1`,
    ...scopeFields(scope),start,today),
  list(db,'SELECT day FROM coverage_due_scopes WHERE scope=? AND day>=? AND day<=?',key,start,today)
 ]);
 const planned=new Set(schedule.map(scopeKey)),dueKeys=new Set(due.items.map(scopeKey));
 const todayLate=Date.parse(stamp)>=Date.parse(today+'T06:30:00+07:00');
 const registered=new Set(journals.map(x=>x.day));
 const expectedToday=await list(db,'SELECT scope FROM coverage_due_scopes WHERE day=?',today);
 const expectedKeys=new Set(expectedToday.map(e=>e.scope));
 const bounds=new Map(settings.map(x=>[x.scope,x.interval_days]));
 const recent=new Map(runs.map(x=>[x.scope,x]));
 const counts=new Map(charts.map(x=>[scopeKey(x),x]));
 const expected=new Map(expectations.map(x=>[x.scope,x]));
 const scopes=new Map([...schedule,...expectations,...charts,scope].map(s=>[scopeKey(s),scopeOf(s)]));
 const rows=Array.from(scopes,([k,s])=>{
  const c=counts.get(k),e=expected.get(k),r=recent.get(k);
  const active=planned.has(k),present=c?.latest===today,isDue=dueKeys.has(k);
  const expectedNow=expectedKeys.has(k),policy=coverageRetryPolicy(r,stamp);
  let status='unscheduled';
  if(present)status='observed';
  else if(r?.status==='running'&&!policy.allowed)status='running';
  else if((active&&isDue)||expectedNow){
   if(r?.status==='error')status='error';
   else if(r?.status==='ok'||r?.status==='imported')status='source_older';
   else status=todayLate?'overdue':'pending';
  }else if(active)status='not_due';
  return {...s,key:k,days7:c?.days7||0,days30:c?.days30||0,days90:c?.days90||0,latest:c?.latest??null,
    scheduled:e?.scheduled||0,missing:e?.missing||0,active,interval:bounds.get(k)||1,status,
    retry:!present&&active&&isDue&&policy.allowed&&(todayLate||r?.status==='error'||r?.status==='ok'),
    retryReason:policy.reason??null,lastError:r?.status==='error'?r.detail:null};
 }).sort((a,b)=>a.country.localeCompare(b.country)||a.store.localeCompare(b.store)||a.collection.localeCompare(b.collection)||a.category.localeCompare(b.category));
 const selected=rows.find(r=>r.key===key),evidence=new Map(chartDays.map(x=>[x.day,x]));
 const plannedSet=new Set(plannedDays.map(x=>x.day));
 const dates=Array.from({length:span},(_,i)=>shiftDay(today,-i));
 const calendar=dates.map(day=>{
  const entry=evidence.get(day),planned=plannedSet.has(day);
  let state=registered.has(day)?(planned?'missing':'not_due'):'unknown';
  if(day===today&&!entry&&(planned||dueKeys.has(key)))state=selected.status;
  return {day,state:entry?'observed':state,planned,id:entry?.id,depth:entry?.depth,source:entry?.source,captured:entry?.observed_at};
 });
 const unrecorded=dates.filter(d=>firstLog?.day&&d>=firstLog.day&&!registered.has(d)&&(d!==today||todayLate));
 return {today,span,selected,rows,calendar,firstPlanDay:firstLog?.day??null,unrecorded,todayRecorded:registered.has(today),todayLate};
}

async function coverageHealthApi(db,scope,path,body,reading){
 if(path==='/coverage-health'&&reading)return coverageHealthBoard(db,scope,Number(body.span??30));
 if(path==='/coverage-health-record'&&!reading)return coverageRecordPlan(db);
 if(path==='/coverage-health-retry'&&!reading)return coverageRetry(db,scope,body.day);
 throw problem(405,'Phương thức không hỗ trợ cho độ phủ dữ liệu.');
}
