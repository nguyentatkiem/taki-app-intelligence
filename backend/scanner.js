// One observation per store, country and app ID. No cross-store identity guesses.
const scanVersion='TAKI-GLOBAL-2.0.0-r2';
const scanCountries=Object.keys(regions);
const scanTopics=nicheCatalog.filter(t=>t.category==='all');
const scanKey=(store,country)=>store+'|'+country;
const scanOrder=(a,b)=>b.score-a.score||b.known-a.known||b.top20-a.top20||a.best-b.best||a.ref.localeCompare(b.ref);
const scanFactorNames=['Hạng tốt nhất','Độ phủ Top 50','Chênh lệch Việt Nam','Ngách ít tên khớp','Tăng hạng','Mới phát hành'];
const scanMax=[25,20,20,15,15,5];
const scanGuide=[
 'Cùng ngày theo giờ Việt Nam. Mỗi kho lấy tối đa 100 vị trí miễn phí tổng hợp ở từng nước. Mỗi hồ sơ ứng dụng có một mã theo kho. Không ghép theo tên hoặc cộng hai kho.',
 'Danh sách ưu tiên gồm mã vào Top 50 ở ít nhất một thị trường ngoài Việt Nam, có ngách nhận diện và một hồ sơ khác cùng ngách để đối chiếu. Xếp theo điểm, độ phủ tiêu chí, số nước Top 20, hạng tốt nhất và mã hồ sơ. Tối đa 100 dòng, nhiều mã có thể cùng ngách.',
 'Chênh lệch chỉ được xác định khi có Top 100 Việt Nam cùng kho và mã đó vào Top 20 tại ít nhất hai nước khác. Tách riêng ngoài Top 100 và hạng 51–100 ở Việt Nam. Vắng khỏi bảng không chứng minh app chưa phát hành hay ít người dùng.',
 'Ngách được đánh dấu khi có ít nhất hai mã khác nhau trong Top 20 ở tổng cộng ba nước ngoài Việt Nam trở lên và tối đa ba tên khớp trong Top 100 Việt Nam cùng kho. Ghép từ tên có thể thiếu hoặc nhầm, nhất là giữa các ngôn ngữ. Đây là tín hiệu để thử nghiệm.',
 'Tăng nhanh khi đang ở Top 50 và tăng ít nhất 10 bậc trong một ngày hoặc 25 bậc trong bảy ngày. Cần cùng mã, kho, nước, loại bảng, nguồn và đúng mốc. Vào bảng lần đầu không được quy thành mức tăng. Mới phát hành cần ngày công bố cách ngày báo cáo từ 0 đến 90 ngày.',
 'Điểm là tổng sáu tiêu chí. Dữ liệu thiếu để trống, không cộng điểm và không phân bổ lại. Độ phủ là tổng trọng số có dữ liệu. Không suy ra số lượt cài, lợi nhuận hay doanh thu từ thứ hạng.'
];
async function scanHeads(db,date){
 return list(db,`SELECT id,store,country,source,data_day,observed_at,source_updated,depth FROM
  (SELECT id,store,country,source,data_day,observed_at,source_updated,coalesce(verified_depth,depth) depth,
    row_number() OVER (PARTITION BY store,country,data_day ORDER BY COALESCE(source_updated,observed_at) DESC,observed_at DESC,id DESC) AS n
   FROM trending_charts WHERE data_day IN (?,?,?) AND collection='top_free' AND category='all')
  WHERE n=1 ORDER BY data_day DESC,store,country`,date,previousDay(date),shiftDay(date,-7));
}
async function scanInputs(db,date,heads){
 const current=heads.filter(h=>h.data_day===date&&Object.hasOwn(regions,h.country)&&STORES.includes(h.store));
 const index=new Map(current.map(h=>[scanKey(h.store,h.country),h]));
 const prev=heads.filter(h=>h.data_day!==date&&index.get(scanKey(h.store,h.country))?.source===h.source);
 const rows=async (charts,details)=>charts.length?list(db,`SELECT e.chart_id,e.rank,e.app_id AS id${details?',e.title,e.publisher,e.released':''}
  FROM trending_chart_entries e WHERE e.chart_id IN (SELECT value FROM json_each(?))
  AND e.rank<=100 ORDER BY e.chart_id,e.rank`,JSON.stringify(charts.map(h=>h.id))):[];
 const [today,older,tail]=await Promise.all([rows(current,true),rows(prev,false),
  list(db,`SELECT chart_id,app_id AS id,rank FROM trending_chart_entries WHERE rank>100 AND rank<=200 AND chart_id IN
   (SELECT value FROM json_each(?)) ORDER BY chart_id,rank`,JSON.stringify(current.filter(c=>c.country==='VN').map(c=>c.id)))]);
 const buckets=new Map();
 for(const a of [today,older].flat()){
  if(!buckets.has(a.chart_id))buckets.set(a.chart_id,[]);
  buckets.get(a.chart_id).push(a);
 }
 const good=h=>{
  const items=buckets.get(h.id)||[];
  return items.length===Math.min(h.depth,100)&&items.length>0&&items.every((x,i)=>x.rank===i+1);
 };
 const history=new Map(prev.filter(good).map(h=>[scanKey(h.store,h.country)+'|'+h.data_day,{...h,ranks:new Map(buckets.get(h.id).map(a=>[a.id,a.rank]))}]));
 const source=[],apps=new Map(),home={},lookup=new Map(),events=[];
 const labelCache=new Map();
 for(const store of STORES)for(const country of scanCountries){
  const key=scanKey(store,country),h=index.get(key);
  if(!h||!good(h)){source.push({store,country,used:0,status:h?'invalid':'missing'});continue;}
  const group=buckets.get(h.id),used=group.length;
  const d1=history.get(key+'|'+previousDay(date)),d7=history.get(key+'|'+shiftDay(date,-7));
  const meta={...h,used,d1:d1?.id||null,d7:d7?.id||null,status:used===100?'full':'partial',leader:group[0].title};
  source.push(meta);lookup.set(key,meta);
  if(country==='VN'){
   home[store]={used,tail:new Map(tail.filter(x=>x.chart_id===h.id).map(x=>[x.id,x.rank]))};
  }
  for(const a of group){
   const ref=store+'|'+a.id;
   let app=apps.get(ref);
   if(!app){app={ref,store,id:a.id,records:[],matches:new Map()};apps.set(ref,app);}
   if(!labelCache.has(a.title))labelCache.set(a.title,matchTopic(a.title,'all'));
   const match=labelCache.get(a.title);
   if(match)app.matches.set(match.key,(app.matches.get(match.key)||0)+1);
   const movement=biMove(a,meta,[d1,d7],date);
   const entry={country,rank:a.rank,title:a.title,publisher:a.publisher,release:a.released,match,
    d1:movement.d1,d7:movement.d7,burst:movement.burst,recent:movement.recent,entered:movement.entered};
   app.records.push(entry);
   if(country!=='VN'&&entry.burst)events.push({ref,...entry});
  }
 }
 // Use the most frequent unambiguous title match, break ties with the best-ranked matched title.
 for(const a of apps.values()){
  a.records.sort((x,y)=>x.rank-y.rank||x.country.localeCompare(y.country));
  const matched=a.records.filter(x=>x.match).sort((x,y)=>a.matches.get(y.match.key)-a.matches.get(x.match.key));
  a.key=matched[0]?.match.key||null;a.match=matched[0]?.match.word||null;a.matchCountry=matched[0]?.country||null;
  a.local=a.records.find(x=>x.country==='VN');
  a.away=a.records.filter(x=>x.country!=='VN');
 }
 return {apps,source,home,lookup,events};
}
function scanGroups(inputs){
 const groups=new Map();
 for(const store of STORES)for(const t of scanTopics){
  const all=[...inputs.apps.values()].filter(a=>a.store===store&&a.key===t.key);
  if(!all.length)continue;
  const local=all.filter(a=>a.local), foreign=all.filter(a=>a.away.length);
  const leaders=foreign.filter(a=>a.away[0].rank<=20);
  const countries=[...new Set(leaders.flatMap(a=>a.away.filter(x=>x.rank<=20).map(x=>x.country)))].sort();
  const complete=inputs.home[store]?.used===100;
  const demand=countries.length>=3&&leaders.length>=2;
  const rivals=all.slice().sort((a,b)=>(a.local?.rank||101)-(b.local?.rank||101)||a.records[0].rank-b.records[0].rank||a.ref.localeCompare(b.ref));
  groups.set(store+'|'+t.key,{store,key:t.key,label:t.label,idea:t.name,users:t.audience,promise:t.promise,goal:t.goal,
   local:complete?local.length:null,observed:local.length,leaders:leaders.length,countries,foreign:foreign.length,
   rare:complete&&local.length<=3&&demand,demand,rivals});
 }
 return groups;
}
function scanCard(a,inputs,groups,day){
 const best=a.away[0],group=groups.get(a.store+'|'+a.key);
 const vn=inputs.home[a.store],vnRank=a.local?.rank??vn?.tail.get(a.id)??null,full=vn?.used===100;
 const top20=a.away.filter(x=>x.rank<=20).length,top50=a.away.filter(x=>x.rank<=50).length;
 const gap=!full?'missing':top20<2?'weak':vnRank==null||vnRank>100?'outside':vnRank>50?'lower':'inside';
 const up=a.away.filter(x=>x.burst).sort((x,y)=>Math.max(y.d1||0,y.d7||0)-Math.max(x.d1||0,x.d7||0))[0];
 const recent=a.away.find(x=>x.recent);
 const dates=a.away.filter(x=>x.release&&x.release.slice(0,10)<=day);
 const comparable=a.away.some(x=>x.d1!=null||x.d7!=null);
 const factors=[
  best.rank<=5?25:best.rank<=10?21:best.rank<=20?17:best.rank<=50?10:5,
  Math.min(20,top50*4),
  !full?null:gap==='outside'?20:gap==='lower'?12:0,
  group?.local==null?null:group.rare?15:group.demand&&group.local<=5?7:0,
  !comparable?null:up?15:a.away.some(x=>x.d1>0||x.d7>0)?5:0,
  !dates.length?null:recent?5:0
 ];
 const score=factors.reduce((n,f)=>n+(f||0),0),known=factors.reduce((n,f,i)=>n+(f===null?0:scanMax[i]),0);
 const release=recent||dates[0];
 const matched=a.records.find(x=>x.country===a.matchCountry);
 return {ref:a.ref,store:a.store,id:a.id,key:a.key,match:a.match,matchCountry:a.matchCountry,matchedName:matched?.title,
  name:best.title,publisher:best.publisher,best:best.rank,lead:best.country,top20,top50,reach:a.away.length,
  gap,vnRank,full,score,known,factors,recent:!!recent,release:release?.release||null,releaseMarket:release?.country||null,
  burst:!!up,fast:up?.country||null,rare:group?.rare||false,eligible:!!(top50&&group&&group.rivals.length>=2),
  ranks:a.away.map(x=>[x.country,x.rank,x.d1,x.d7,x.entered?1:0])};
}
function scanReference(a){
 const x=a.local||a.away[0];
 return {id:a.id,ref:a.ref,store:a.store,country:x.country,rank:x.rank,name:x.title,publisher:x.publisher,markets:a.records.length};
}
async function buildScanner(db,day,heads,id){
 const inputs=await scanInputs(db,day,heads);
 const groups=scanGroups(inputs);
 const apps=[...inputs.apps.values()].filter(a=>a.away.length).map(a=>scanCard(a,inputs,groups,day)).sort(scanOrder);
 const eligible=apps.filter(a=>a.eligible),top=eligible.slice(0,100);
 const covers=top.map(a=>[inputs.lookup.get(scanKey(a.store,a.lead)).id,a.id]);
 const images=covers.length?await list(db,`SELECT c.store,e.app_id,e.image FROM json_each(?) j
  JOIN trending_chart_entries e ON e.chart_id=json_extract(j.value,'$[0]') AND e.app_id=json_extract(j.value,'$[1]')
  JOIN trending_charts c ON c.id=e.chart_id`,JSON.stringify(covers)):[];
 const art=new Map(images.map(x=>[x.store+'|'+x.app_id,officialIcon(x.image)]));
 for(const app of top)app.image=art.get(app.ref)||'';
 const gaps=apps.filter(a=>a.gap==='outside'||a.gap==='lower');
 const rising=apps.filter(a=>a.burst),fresh=apps.filter(a=>a.burst&&a.recent);
 const topics=[...groups.values()].map(({rivals,...g})=>({...g,refs:rivals.slice(0,5).map(scanReference)}))
  .sort((x,y)=>Number(y.rare)-Number(x.rare)||y.countries.length-x.countries.length||y.leaders-x.leaders||x.key.localeCompare(y.key));
 const examples=new Map();
 const markets=inputs.source.map(s=>{
  const found=apps.filter(a=>s.store===a.store&&a.ranks.some(x=>x[0]===s.country&&x[1]<=20));
  const picks=found.filter(a=>a.eligible).slice(0,5);
  for(const a of picks)examples.set(a.ref,a);
  return {...s,picks:picks.map(a=>a.ref),gaps:found.filter(a=>['outside','lower'].includes(a.gap)).length};
 });
 const strong=markets.filter(c=>c.used===100),foreign=markets.filter(c=>c.country!=='VN'&&c.used);
 const counts={markets:scanCountries.filter(k=>markets.some(c=>c.country===k&&c.used>0)).length,
   complete:scanCountries.filter(k=>strong.filter(c=>c.country===k).length===2).length,
   charts:strong.length,positions:markets.reduce((n,x)=>n+x.used,0),abroad:apps.length,eligible:eligible.length,
   gaps:gaps.length,outside:gaps.filter(a=>a.gap==='outside').length,lower:gaps.filter(a=>a.gap==='lower').length,
   comparable:foreign.filter(c=>c.d1||c.d7).length,foreign:foreign.length,fast:rising.length,fresh:fresh.length,
   rare:topics.filter(x=>x.rare).length,knownDates:apps.filter(x=>x.release).length,
   active:apps.filter(x=>x.recent).length,topTopics:new Set(top.map(x=>x.key)).size};
 const pool=new Map();
 // Retain every qualified record, every gap and breakout. Only the first 100 are called the daily Top 100.
 for(const a of [...eligible,...gaps,...rising,...apps.filter(x=>x.recent),...examples.values()])pool.set(a.ref,a);
 const picks=[];
 for(const item of top)if(!picks.some(r=>r.key===item.key)&&picks.length<5)picks.push({ref:item.ref,key:item.key});
 return {id,version:scanVersion,day,counts,markets,topics,top:top.map(a=>a.ref),picks:picks.map(x=>x.ref),
   records:[...pool.values()].sort(scanOrder),guide:scanGuide,weights:scanMax,criteria:scanFactorNames};
}


async function scanArchive(db){
 return list(db,`SELECT id,data_day AS day,created_at AS created,n_top AS n,coverage FROM scanner_editions
  ORDER BY data_day DESC,created_at DESC,id DESC LIMIT 120`);
}
async function scanUnpack(row){
 const bytes=Uint8Array.from(atob(row.snapshot),ch=>ch.charCodeAt(0));
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 const obj=await new Response(stream).json();
 if(row.id!==obj.id||row.data_day!==obj.day)throw problem(500,'Bản lưu không khớp ngày dữ liệu.');
 return {...obj,created:row.created_at};
}
async function scanPack(obj){
 const stream=new Blob([JSON.stringify(obj)]).stream().pipeThrough(new CompressionStream('gzip'));
 const bytes=new Uint8Array(await new Response(stream).arrayBuffer());
 let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return btoa(s);
}
async function scanEdition(db,day,body={},write=false){
 if(body.edition&&!write){
  const row=await sql(db,'SELECT * FROM scanner_editions WHERE id=?',required(body.edition,64,'mã bản tin')).first();
  if(!row||(day&&day!==row.data_day))throw problem(404,'Không tìm thấy báo cáo đúng ngày.');
  return scanUnpack(row);
 }
 const date=nicheDay(day||(await sql(db,`SELECT max(data_day) AS d FROM trending_charts WHERE collection='top_free' AND category='all'`).first())?.d);
 const heads=await scanHeads(db,date);
 const id=await hash(JSON.stringify([scanVersion,date,heads.map(h=>h.id)]));
 if(write&&body.previewId&&id!==body.previewId)throw problem(409,'Bảng vừa được cập nhật. Tải lại trước khi lưu.');
 const existing=await sql(db,'SELECT * FROM scanner_editions WHERE id=?',id).first();
 if(existing)return scanUnpack(existing);
 const r=await buildScanner(db,date,heads,id);
 if(!write)return {...r,created:null};
 if(!r.counts.positions)throw problem(409,'Chưa có bảng hợp lệ trong ngày để lập báo cáo.');
 const payload=await scanPack(r);
 await sql(db,`INSERT OR IGNORE INTO scanner_editions(id,data_day,created_at,n_top,coverage,snapshot) VALUES(?,?,?,?,?,?)`,
  id,date,now(),r.top.length,r.counts.complete,payload).run();
 const stored=await sql(db,'SELECT * FROM scanner_editions WHERE id=?',id).first();
 if(!stored)throw problem(500,'Chưa xác nhận được bản lưu.');
 return scanUnpack(stored);
}
function scanReceipt(r){
 return {id:r.id,day:r.day,version:r.version,created:r.created,counts:r.counts,top:r.top,
  leaders:r.picks.map(ref=>{const a=r.records.find(x=>x.ref===ref);return {name:a.name,store:a.store,lead:a.lead,rank:a.best,idea:nicheByKey(a.key).name};}),
  missing:r.markets.filter(x=>x.used!==100).map(x=>[x.store,x.country,x.status,x.used])};
}
async function scanRead(db,day,body){
 if(body.receipt===true)return scanReceipt(await scanEdition(db,day,body));
 const [r,archive,dates]=await Promise.all([scanEdition(db,day,body),scanArchive(db),
  list(db,`SELECT DISTINCT data_day AS day FROM trending_charts WHERE collection='top_free' AND category='all' ORDER BY data_day DESC LIMIT 365`)]);
 return {...r,archive,dates};
}

