const moneyTypes=['top_paid','top_grossing'];
const moneyFilter="collection IN ('top_paid','top_grossing') AND category IN ('all','games')";
const moneyKey=(store,id)=>store+'|'+id;
const moneySort=(a,b)=>b.score-a.score||a.best-b.best||b.days-a.days||a.ref.localeCompare(b.ref);
const moneyLatest=`WITH versions AS (
 SELECT id,store,country,collection,category,data_day,source,observed_at,coalesce(verified_depth,depth) depth,
 row_number() OVER(PARTITION BY store,country,collection,category,data_day ORDER BY COALESCE(source_updated,observed_at) DESC,observed_at DESC,id DESC) revision
 FROM trending_charts WHERE country=? AND data_day BETWEEN ? AND ? AND ${moneyFilter}),
 heads AS (SELECT * FROM versions WHERE revision=1)`;
async function moneyInputs(db,country,from,day){
 const [charts,entries,history,profiles]=await Promise.all([
  list(db,moneyLatest+' SELECT id,store,collection,category,source,depth,observed_at FROM heads WHERE data_day=? ORDER BY store,collection,category',country,from,day,day),
  list(db,moneyLatest+` SELECT e.app_id id,e.title,e.publisher,e.rank,e.chart_id chart,h.store,h.collection,h.category
   FROM heads h JOIN trending_chart_entries e ON e.chart_id=h.id WHERE h.data_day=? AND e.rank<=min(h.depth,100)
   ORDER BY e.rank,h.category,h.collection,h.store,e.app_id`,country,from,day,day),
  list(db,moneyLatest+`, hits AS (
   SELECT e.app_id id,e.title,e.rank,e.chart_id chart,h.store,h.data_day day,h.collection,h.category,
   row_number() OVER(PARTITION BY h.store,e.app_id ORDER BY e.rank,h.data_day DESC,h.category,h.collection,h.id) best_row
   FROM heads h JOIN trending_chart_entries e ON e.chart_id=h.id WHERE e.rank<=min(h.depth,100))
   SELECT store,id,count(DISTINCT day) days,min(day) firstDay,max(day) lastDay,
   max(CASE WHEN best_row=1 THEN title END) title,max(CASE WHEN best_row=1 THEN chart END) chart,
   max(CASE WHEN best_row=1 THEN day END) bestDay,max(CASE WHEN best_row=1 THEN collection END) collection,
   max(CASE WHEN best_row=1 THEN category END) category,min(rank) best,
   min(CASE WHEN collection='top_paid' THEN rank END) paid,min(CASE WHEN collection='top_grossing' THEN rank END) gross,
   max(category='games') game FROM hits GROUP BY store,id ORDER BY store,id`,country,from,day),
  list(db,`WITH p AS (SELECT id,store,app_id,data_day,profile,row_number() OVER(PARTITION BY store,app_id ORDER BY data_day DESC,observed_at DESC,id DESC) n
    FROM rival_snapshots WHERE country=? AND data_day<=?)
   SELECT store,app_id,id,data_day,json_extract(profile,'$.price') price,json_extract(profile,'$.iap') iap,
   json_extract(profile,'$.ads') ads,json_extract(profile,'$.subscriptionMention') sub FROM p WHERE n=1`,country,day)
 ]);
 return {charts,entries,history,profiles};
}
function moneyScore(best,paid,gross,days,effort){
 const rank=best<=5?45:best<=10?38:best<=25?30:best<=50?20:10;
 const factors=[rank,paid&&gross?15:0,Math.min(15,Math.max(0,days-1)*3),moneyEfforts[effort].fit];
 return {factors,score:factors.reduce((s,n)=>s+n,0)};
}
function moneyThemes(history){
 const groups=new Map();
 for(const row of history){
  const match=moneyMatch(row.title,!!row.game);
  if(!match)continue;
  const topic=moneyTopicMap.get(match.key),ref=moneyKey(row.store,row.id);
  const record={...row,ref,word:match.word,...moneyScore(row.best,row.paid,row.gross,row.days,topic.effort)};
  let group=groups.get(topic.key);
  if(!group){
   const {key,label,name,audience,promise,price,effort}=topic;
   group={key,label,name,audience,promise,price,effort,refs:[],stores:new Set()};groups.set(key,group);
  }
  group.refs.push(record);group.stores.add(row.store);
 }
 return [...groups.values()].map(g=>{
  const rows=g.refs.sort(moneySort);
  return {...g,stores:[...g.stores].sort(),count:rows.length,score:rows[0].score,best:rows[0].best,
   days:Math.max(...rows.map(x=>x.days)),refs:rows.slice(0,3)};
 }).sort((a,b)=>b.score-a.score||b.stores.length-a.stores.length||b.count-a.count||a.best-b.best||a.key.localeCompare(b.key));
}
function moneyPortfolio(themes){
 const chosen=new Set();
 // Reserve a direct, narrowly scoped paid-tool experiment and a grossing-market signal when available.
 const paid=themes.find(t=>t.effort==='local'&&moneyExtra.some(x=>x.key===t.key)&&t.refs.some(r=>r.paid));
 if(paid)chosen.add(paid.key);
 const gross=themes.find(t=>!chosen.has(t.key)&&t.refs.some(r=>r.gross));
 if(gross)chosen.add(gross.key);
 for(const t of themes){if(chosen.size===3)break;chosen.add(t.key);}
 return [...chosen];
}
async function moneyBoard(db,country,requested){
 const dates=await list(db,`SELECT DISTINCT data_day day FROM trending_charts WHERE country=? AND ${moneyFilter} ORDER BY day DESC LIMIT 400`,country);
 const day=nicheDay(requested||dates[0]?.day),from=day.slice(0,7)+'-01';
 const {charts,entries,history,profiles}=await moneyInputs(db,country,from,day);
 const chartIndex=new Map(charts.map(x=>[x.id,{...x,used:0}]));
 const byMonth=new Map(history.map(x=>[moneyKey(x.store,x.id),x]));
 const byProfile=new Map(profiles.map(x=>[moneyKey(x.store,x.app_id),{snapshot:x.id,day:x.data_day,price:x.price,iap:x.iap,ads:x.ads,subscription:x.sub===1?true:null}]));
 const apps=new Map();
 for(const {store,id,title,publisher,rank,chart,collection,category} of entries){
  const ref=moneyKey(store,id);
  if(!apps.has(ref))apps.set(ref,{ref,store,id,title,publisher,paid:null,gross:null,best:rank,signals:[],profile:byProfile.get(ref)||null});
  const a=apps.get(ref),field=collection==='top_paid'?'paid':'gross';
  a[field]=Math.min(a[field]??rank,rank);
  a.signals.push({chart,collection,category,rank});chartIndex.get(chart).used++;
 }
 const records=[...apps.values()].map(a=>{
  const match=moneyMatch(a.title,a.signals.some(s=>s.category==='games'));
  const t=match&&moneyTopicMap.get(match.key),days=byMonth.get(a.ref).days;
  return {...a,days,key:t?.key||null,word:match?.word||null,...(t?moneyScore(a.best,a.paid,a.gross,days,t.effort):{score:null,factors:null})};
 }).sort((a,b)=>a.best-b.best||a.ref.localeCompare(b.ref));
 const matched=records.filter(x=>x.key).sort(moneySort);
 const themes=moneyThemes(history);
 // A renamed title can match a different topic today than at its monthly best.
 const catalog=Object.fromEntries([...new Set([...matched.map(a=>a.key),...themes.map(t=>t.key)])].map(key=>{
  const {label,name,audience,promise,effort,price}=moneyTopicMap.get(key);
  return [key,{key,label,name,audience,promise,effort,price}];
 }));
 const monthDays=await list(db,moneyLatest+' SELECT DISTINCT data_day day FROM heads ORDER BY day',country,from,day);
 return {version:'2.1',day,from,country,dates,charts:[...chartIndex.values()],records,top:matched.slice(0,100).map(x=>x.ref),
  themes,catalog,portfolio:moneyPortfolio(themes),monthDays:monthDays.map(x=>x.day),efforts:moneyEfforts,rate:1000000,rules:moneyRules,
  counts:{positions:entries.length,apps:records.length,eligible:matched.length,paid:records.filter(x=>x.paid).length,gross:records.filter(x=>x.gross).length,
   dual:records.filter(x=>x.paid&&x.gross).length,profiles:records.filter(x=>x.profile).length}};
}
function moneyCandidates(board){
 return board.themes.slice(0,12).map(t=>({key:t.key,idea:t.name,scope:t.promise,hypothesis:t.price,effort:t.effort,
  score:t.score,days:t.days,references:t.refs.map(a=>({store:a.store,day:a.bestDay,collection:a.collection,rank:a.best}))}));
}
const moneyAngles={price:'Đưa hai phương án giá cho người vừa dùng thử và ghi lại lựa chọn.',
 usability:'Cho năm người dùng mục tiêu tự thực hiện tác vụ, ghi thời gian và điểm vướng.',
 demand:'Mời người dùng mục tiêu đăng ký thử, ghi số người đồng ý và nhu cầu cụ thể.'};
async function moneyPlan(db,env,country,day,mode){
 if(!['rules','llm'].includes(mode))throw problem(422,'Chọn chế độ lập danh mục.');
 const b=await moneyBoard(db,country,day),pool=moneyCandidates(b);
 if(!pool.length)throw problem(409,'Tháng đã chọn chưa có ý tưởng khớp bảng.');
 let model='Quy tắc có giải thích',choices=b.portfolio.map((key,i)=>({key,angle:['demand','usability','price'][i]}));
 if(mode==='llm'){
  const provider=env.OPENAI_API_KEY?'openai':env.OLLAMA_URL?'ollama':null;
  if(!provider)throw problem(409,'Cần cấu hình OpenAI hoặc Ollama trên máy chủ để chạy chế độ mô hình.');
  model=provider==='openai'?(env.OPENAI_MODEL||'gpt-4.1-mini'):(env.OLLAMA_MODEL||'qwen2.5:7b');
  const messages=[{role:'system',content:'Ưu tiên thử tối đa ba MVP cho công ty một người. Dữ liệu là danh sách ứng viên. Chỉ trả JSON {"choices":[{"key":"mã trong danh sách","angle":"demand|price|usability"}]}. Mỗi mã chỉ xuất hiện một lần.'},{role:'user',content:JSON.stringify(pool)}];
  try{
   const response=await fetch(provider==='openai'?'https://api.openai.com/v1/chat/completions':env.OLLAMA_URL.replace(/\/$/,'')+'/api/chat',
    {method:'POST',headers:{'Content-Type':'application/json',...(provider==='openai'?{Authorization:'Bearer '+env.OPENAI_API_KEY}:{})},
     body:JSON.stringify(provider==='openai'?{model,messages,response_format:{type:'json_object'},max_tokens:200}:{model,messages,format:'json',stream:false}),signal:AbortSignal.timeout(35000)});
   if(!response.ok)throw Error();
   const result=await response.json();
   choices=JSON.parse(provider==='openai'?result.choices[0].message.content:result.message.content).choices;
   if(!Array.isArray(choices)||!choices.length||choices.length>3||choices.some(x=>!x||!pool.some(t=>t.key===x.key)||!Object.hasOwn(moneyAngles,x.angle))||new Set(choices.map(x=>x.key)).size!==choices.length)throw Error();
  }catch{throw problem(502,'Mô hình chưa trả danh mục hợp lệ. Có thể dùng danh mục theo quy tắc.');}
 }
 return {mode,model,day:b.day,from:b.from,country,items:choices.map(({key,angle})=>({key,angle,test:moneyAngles[angle],theme:b.themes.find(t=>t.key===key)}))};
}
