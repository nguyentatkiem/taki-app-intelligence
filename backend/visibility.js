const visEngine='google_ai_mode';
const visTidy=s=>String(s??'').normalize('NFC').trim().replace(/\s+/gu,' ');
const visGl=country=>country==='GB'?'uk':country.toLowerCase();

function visQuota(env) {
 const n=Number(env.TAKI_VISIBILITY_DAILY_CALLS);
 return Number.isSafeInteger(n)&&n>=1&&n<=100?n:0;
}
function visLink(value) {
 try {
  const u=new URL(value);
  if(u.protocol!=='https:'||u.username||u.password||u.href.length>2000)return '';
  for(const k of Array.from(u.searchParams.keys()))if(/api[_-]?key|access[_-]?token/i.test(k))return '';
  return u.href;
 }catch{return '';}
}
function visTextBlocks(blocks) {
 const out=[];
 function visit(node,depth) {
  if(depth>16||!node)return;
  if(Array.isArray(node)){for(const item of node)visit(item,depth+1);return;}
  if(typeof node==='string'){if(node.trim())out.push(visTidy(node));return;}
  if(typeof node!=='object')return;
  for(const key of ['snippet','text_blocks','list','table','headers','rows','cells']){
   if(node[key]!=null)visit(node[key],depth+1);
  }
 }
 visit(blocks,0);
 return out.join('\n');
}
function visMention(answer,aliases) {
 // Use token boundaries for space-delimited names, literal substrings for CJK/Thai.
 const terms=[...aliases].sort((a,b)=>b.length-a.length).map(term=>{
  const literal=term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  return /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(term)?literal:'(?<![\\p{L}\\p{N}])'+literal+'(?![\\p{L}\\p{N}])';
 });
 const pattern=new RegExp(terms.join('|'),'giu');
 const matches=[...answer.matchAll(pattern)],pos=matches[0]?.index??0,start=Math.max(0,pos-100);
 return {mentions:matches.length,excerpt:(start?'…':'')+answer.slice(start,start+360)+(answer.length>start+360?'…':'')};
}
function visNormalize(monitor,raw) {
 const meta=raw?.search_metadata,p=raw?.search_parameters;
 if(!meta||meta.status!=='Success'||raw.error||p?.engine!==visEngine)throw problem(422,'Cần phản hồi thành công từ SerpApi Google AI Mode.');
 if(visTidy(p.q)!==monitor.query_text||![visGl(monitor.country),monitor.country.toLowerCase()].includes(String(p.gl).toLowerCase())||String(p.hl).toLowerCase()!==monitor.language)throw problem(422,'Câu hỏi, quốc gia hoặc ngôn ngữ trong tệp khác cấu hình theo dõi.');
 if(typeof meta.id!=='string'||!/^[a-z\d_-]{6,100}$/i.test(meta.id))throw problem(422,'Thiếu mã lượt tìm kiếm của nhà cung cấp.');
 // SerpApi may use "YYYY-MM-DD HH:mm:ss UTC" or an ISO timestamp.
 const rawStamp=String(meta.processed_at||meta.created_at||'');
 if(!/(?:Z| UTC|[+-]\d\d:\d\d)$/i.test(rawStamp))throw problem(422,'Thiếu múi giờ nguồn.');
 const stamp=Date.parse(rawStamp.replace(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d:\d\d) UTC$/,'$1T$2Z'));
 if(!Number.isFinite(stamp)||stamp>Date.now()+300000)throw problem(422,'Mốc giờ nguồn không hợp lệ.');
 const observed=new Date(stamp).toISOString(),answer=visTextBlocks(raw.text_blocks);
 const citations=[],seen=new Set();
 for(const ref of Array.isArray(raw.references)?raw.references:[]){
  const url=visLink(ref?.link);if(!url||seen.has(url))continue;
  seen.add(url);citations.push({url,title:visTidy(ref.title||new URL(url).hostname).slice(0,240)});
  if(citations.length===30)break;
 }
 const match=answer?visMention(answer,[monitor.brand,...JSON.parse(monitor.aliases)]):{mentions:null,excerpt:''};
 return {id:meta.id,observed,day:observedDay(observed),status:answer?'answer':'no_answer',...match,citations};
}
async function visStore(db,m,raw,origin) {
 const r=visNormalize(m,raw);
 await sql(db,`INSERT INTO visibility_observations(monitor_id,source_id,observed_at,observed_day,origin,status,mentions,excerpt,citations)
 VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(monitor_id,source_id) DO NOTHING`,
 m.id,r.id,r.observed,r.day,origin,r.status,r.mentions,r.excerpt,JSON.stringify(r.citations)).run();
 return {sourceId:r.id,day:r.day,status:r.status};
}
async function visBudget(db,env,day) {
 const cap=visQuota(env),{used}=await sql(db,'SELECT count(*) AS used FROM visibility_attempts WHERE budget_day=?',day).first();
 return {cap,used,remaining:Math.max(0,cap-used),configured:Boolean(env.SERPAPI_KEY&&cap)};
}
async function visPlan(db,env,today) {
 const budget=await visBudget(db,env,today);
 const items=budget.configured&&budget.remaining?await list(db,`SELECT m.id,m.country FROM visibility_monitors m
  WHERE m.paid_enabled=1 AND NOT EXISTS (SELECT 1 FROM visibility_attempts a WHERE a.monitor_id=m.id AND a.budget_day=?)
  ORDER BY COALESCE((SELECT MAX(a.budget_day) FROM visibility_attempts a WHERE a.monitor_id=m.id),'') ASC,m.created_at,m.id LIMIT ?`,today,budget.remaining):[];
 return {day:today,budget,items};
}
async function visCollect(db,env,m,today) {
 if(!m.paid_enabled||!env.SERPAPI_KEY||!visQuota(env))throw problem(409,'Cần bật theo dõi có phí, cấu hình khóa và hạn mức máy chủ.');
 // One atomic conditional insert reserves both the monitor/day and a slot across all markets.
 const claim=await sql(db,`INSERT INTO visibility_attempts(monitor_id,budget_day,status,started_at)
 SELECT ?,?,'reserved',? WHERE EXISTS(SELECT 1 FROM visibility_monitors WHERE id=? AND paid_enabled=1)
 AND (SELECT count(*) FROM visibility_attempts WHERE budget_day=?)<? ON CONFLICT(budget_day,monitor_id) DO NOTHING`,
 m.id,today,now(),m.id,today,visQuota(env)).run();
 if(!claim.meta?.changes)return {status:'skipped',detail:'Đã giữ lượt hôm nay hoặc hết hạn mức.'};
 try {
  const u=new URL('https://serpapi.com/search.json');
  u.search=new URLSearchParams({engine:visEngine,q:m.query_text,gl:visGl(m.country),hl:m.language,api_key:env.SERPAPI_KEY}).toString();
  const raw=JSON.parse(await fetchSource(u.href,{redirect:'error'}));
  const r=await visStore(db,m,raw,'api');
  await sql(db,'UPDATE visibility_attempts SET status=?,source_id=? WHERE monitor_id=? AND budget_day=?',r.status,r.sourceId,m.id,today).run();
  return r;
 }catch(error){
  const detail=error.status?error.message:'Phản hồi nguồn chưa xử lý được.';
  await sql(db,"UPDATE visibility_attempts SET status='failed',detail=? WHERE monitor_id=? AND budget_day=?",detail,m.id,today).run();
  return {status:'failed',detail};
 }
}
async function visibilityApi(db,env,scope,path,body,reading) {
 const today=observedDay(now()),country=scope.country;
 if(reading&&path==='/visibility-plan')return visPlan(db,env,today);
 if(!reading&&path==='/visibility-create'){
  const query=visTidy(required(body.term,260,'câu hỏi')),brand=visTidy(required(body.brand,100,'tên thương hiệu'));
  const language=String(body.language||COUNTRIES[country]).toLowerCase();
  if(!/^[a-z]{2,3}(?:-[a-z]{2}|-\d{3})?$/.test(language))throw problem(422,'Mã ngôn ngữ không hợp lệ.');
  if(!Array.isArray(body.aliases??[])||(body.aliases??[]).length>8)throw problem(422,'Tối đa 8 tên khác.');
  const aliases=[...new Set((body.aliases||[]).map(x=>visTidy(required(x,100,'tên khác'))))].filter(x=>x!==brand).sort();
  const id=await hash(JSON.stringify([country,language,query,brand,aliases]));
  await sql(db,`INSERT INTO visibility_monitors(id,country,language,query_text,brand,aliases,created_at)
   VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`,id,country,language,query,brand,JSON.stringify(aliases),now()).run();
  return {id};
 }
 if(reading&&path==='/visibility'){
  const monitors=await list(db,'SELECT * FROM visibility_monitors WHERE country=? ORDER BY created_at DESC,id',country);
  const chosen=monitors.find(x=>x.id===body.monitorId)||monitors[0],span=Number(body.span||30);
  if(![7,30,90].includes(span))throw problem(422,'Khoảng lịch sử cần là 7, 30 hoặc 90 ngày.');
  const from=new Date(Date.parse(today+'T00:00:00Z')-(span-1)*86400e3).toISOString().slice(0,10);
  const history=chosen?await list(db,`SELECT observed_day AS day,COUNT(*) AS samples,COUNT(mentions) AS answers,
    SUM(CASE WHEN mentions>0 THEN 1 ELSE 0 END) AS hit FROM visibility_observations
    WHERE monitor_id=? AND observed_day BETWEEN ? AND ? GROUP BY observed_day ORDER BY observed_day DESC`,chosen.id,from,today):[];
  const rows=chosen?await list(db,`SELECT * FROM visibility_observations WHERE monitor_id=? AND observed_day BETWEEN ? AND ?
   ORDER BY observed_at DESC,source_id LIMIT 50`,chosen.id,from,today):[];
  const attempt=chosen?await sql(db,'SELECT budget_day,status,detail FROM visibility_attempts WHERE monitor_id=? ORDER BY budget_day DESC LIMIT 1',chosen.id).first():null;
  return {country,day:today,provider:'SerpApi · Google AI Mode',budget:await visBudget(db,env,today),monitors:monitors.map(x=>({...x,aliases:JSON.parse(x.aliases)})),id:chosen?.id||'',span,history,rows:rows.map(x=>({...x,citations:JSON.parse(x.citations)})),attempt};
 }
 if(!reading&&['/visibility-opt-in','/visibility-import','/visibility-collect'].includes(path)){
  const m=await sql(db,'SELECT * FROM visibility_monitors WHERE id=? AND country=?',required(body.monitorId,64,'mã câu hỏi'),country).first();
  if(!m)throw problem(404,'Chưa có câu hỏi trong thị trường đã chọn.');
  if(path==='/visibility-import')return visStore(db,m,body.raw,'import');
  if(path==='/visibility-collect')return visCollect(db,env,m,today);
  if(typeof body.enabled!=='boolean')throw problem(422,'Thiếu lựa chọn cho phép dùng lượt API.');
  await sql(db,'UPDATE visibility_monitors SET paid_enabled=? WHERE id=?',Number(body.enabled),m.id).run();
  return {id:m.id,enabled:body.enabled};
 }
 throw problem(404,'Tài nguyên đo hiển thị AI không tồn tại.');
}
