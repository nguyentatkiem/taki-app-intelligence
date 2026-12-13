// Build a country brief from one observed date, using a uniform Top 100 cutoff for the two stores.
const nicheVersion='TAKI-MI-1.6.0';
function nicheDay(value){
 const d=value||observedDay(now());
 if(!Number.isFinite(Date.parse(d))||shiftDay(d,0)!==d||d>observedDay(now()))throw problem(422,'Cần chọn ngày dữ liệu hợp lệ, không ở tương lai.');
 return d;
}
function nicheByKey(key){
 const topic=nicheCatalog.find(t=>t.key===key);
 if(!topic)throw problem(422,'Ngách được chọn chưa có trong danh mục.');
 return topic;
}
async function nicheCharts(db,country,day){
 // Latest source revision for each exact chart. Do not mix countries or add apps from an older date.
 const heads=await list(db,`SELECT id,store,country,category,data_day,source,depth,observed_at FROM (
  SELECT id,store,country,category,data_day,source,coalesce(verified_depth,depth) AS depth,observed_at,
   row_number() OVER(PARTITION BY country,store,category,data_day ORDER BY COALESCE(source_updated,observed_at) DESC,observed_at DESC,id DESC) AS n
   FROM trending_charts WHERE collection='top_free' AND category IN ('all','games') AND
   (data_day=? OR (country=? AND data_day=?))) WHERE n=1 ORDER BY country,category,store`,day,country,previousDay(day));
 const current=heads.filter(x=>x.country===country&&x.data_day===day);
 const ids=current.map(x=>x.id);
 const abroad=heads.filter(x=>x.data_day===day);
 const prior=heads.filter(x=>x.data_day!==day&&current.some(c=>c.store===x.store&&c.category===x.category&&c.source===x.source));
 if(!ids.length)return {current,local:[],reach:new Map(),prior:[],abroad,feedback:new Map()};
 const [rows,reach,oldEntries,samples]=await Promise.all([
  list(db,`SELECT chart_id,rank,app_id AS id,title AS name,image,publisher,released FROM trending_chart_entries
   WHERE rank<=100 AND chart_id IN (SELECT value FROM json_each(?)) ORDER BY chart_id,rank`,JSON.stringify(ids)),
  list(db,`WITH local AS (SELECT DISTINCT c.store,c.category,e.app_id FROM trending_chart_entries e JOIN trending_charts c ON c.id=e.chart_id
   WHERE c.id IN (SELECT value FROM json_each(?)) AND e.rank<=100)
   SELECT c.category,c.store,e.app_id,group_concat(c.country) AS places FROM trending_chart_entries e
   JOIN trending_charts c ON c.id=e.chart_id JOIN local l ON l.app_id=e.app_id AND c.store=l.store AND c.category=l.category
   WHERE c.id IN (SELECT value FROM json_each(?)) AND e.rank<=100 GROUP BY c.category,c.store,e.app_id`,JSON.stringify(ids),JSON.stringify(abroad.map(x=>x.id))),
  prior.length?list(db,`SELECT chart_id,rank,app_id FROM trending_chart_entries WHERE chart_id IN (SELECT value FROM json_each(?)) AND rank<=100`,JSON.stringify(prior.map(x=>x.id))):[],
  Promise.all(current.map(c=>feedbackForChart(db,c,c)))
 ]);
 const local=[],feedback=new Map();
 for(const [i,c] of current.entries()){
  const items=rows.filter(row=>row.chart_id===c.id);
  if(items.length!==Math.min(100,c.depth)||items.some((x,n)=>x.rank!==n+1))throw problem(409,'Bảng xếp hạng thiếu vị trí. Chờ cập nhật trước khi phân tích.');
  c.used=items.length;
  feedback.set(c.id,samples[i]);
  const before=prior.find(p=>p.store===c.store&&p.category===c.category);
  if(before)c.previous=before.id;
  for(const row of items){
   const previous=before&&oldEntries.find(x=>x.chart_id===before.id&&x.app_id===row.id);
   local.push({...row,store:c.store,category:c.category,delta:previous?previous.rank-row.rank:null});
  }
 }
 return {current,local,feedback,abroad,reach:new Map(reach.map(x=>[[x.store,x.category,x.app_id].join('/'),x.places.split(',').sort()]))};
}
function nicheStrength(group,source){
 const apps=group.apps.sort((a,b)=>a.rank-b.rank||a.store.localeCompare(b.store)||a.id.localeCompare(b.id));
 const category=group.category;
 const shops=STORES.map(store=>{
   const head=source.current.find(c=>c.category===category&&c.store===store);
   const members=apps.filter(x=>x.store===store);
   return {store,depth:head?.used||0,entries:head?members.length:null,best:members[0]?.rank??null};
 });
 const both=shops.every(x=>x.entries>0),full=shops.every(x=>x.depth===100);
 const rare=both&&full&&shops.every(x=>x.entries<=3&&x.best<=50);
 const markets=[...new Set(source.abroad.filter(c=>c.category===category).map(c=>c.country))].sort();
 const places=[...new Set(apps.flatMap(x=>x.countries))].sort();
 const stats=apps.filter(x=>x.feedback?.total>0);
 const repeated=stats.filter(x=>x.feedback.total>=10&&x.feedback.count>=3).sort((a,b)=>b.feedback.count-a.feedback.count);
 const pain=repeated[0]?{id:repeated[0].id,store:repeated[0].store,name:repeated[0].name,...repeated[0].feedback}:null;
 const peak=apps[0].rank;
 const factors={
   visibility:peak<=10?35:peak<=25?28:peak<=50?20:10,
   stores:both?20:0,
   space:rare?20:both&&full&&shops.every(x=>x.entries<=5)?10:0,
   spread:markets.length<2?null:Math.min(10,places.length-1),
   pain:pain?10:stats.some(a=>a.feedback.total>=10)?0:null,
   growth:apps.some(x=>x.delta!==null)?(apps.some(x=>x.delta>=10)?5:0):null
 };
 if(!shops.every(x=>x.depth>0))factors.stores=null;
 if(!full)factors.space=null;
 const score=Object.values(factors).reduce((s,n)=>s+(n||0),0);
 const coverage=35+(shops.every(x=>x.depth>0)?20:0)+(full?20:0)+(factors.spread===null?0:10)+(factors.pain===null?0:10)+(factors.growth===null?0:5);
 const reason=both?'Có mặt trên cả hai kho':'Chỉ có tên khớp trên một kho';
 const signal=rare?'Ít app trong Top 100':!full?'Thiếu bảng đủ sâu':!both?'Một kho':'Có đối thủ cùng nhóm';
 return {...group,apps,shops,score,coverage,rare,signal,reason,peak,both,full,places,markets:markets.length,pain,factors,sampled:stats.length,
   samples:stats.reduce((s,x)=>s+x.feedback.total,0),
   eligible:full&&both&&peak<=50};
}
async function computeNiches(db,country,day,source=null){
 source??=await nicheCharts(db,country,day);
 const groups=new Map();
 for(const row of source.local){
  const m=matchTopic(row.name,row.category);if(!m)continue;
  const t=nicheByKey(m.key);
  if(!groups.has(m.key)){
   const {aliases,vi,en,...idea}=t;
   groups.set(m.key,{...idea,term:country==='VN'?vi:en,apps:[]});
  }
  const fb=source.feedback.get(row.chart_id).get(row.id);
  groups.get(m.key).apps.push({...row,matched:m.word,countries:source.reach.get([row.store,row.category,row.id].join('/'))||[country],
   feedback:fb?{scan:fb.scan,at:fb.at,topic:fb.topic,count:fb.count,low:fb.low,total:fb.total,unknown:fb.unknown}:null});
 }
 const items=Array.from(groups.values(),g=>nicheStrength(g,source)).sort((a,b)=>b.score-a.score||a.peak-b.peak||a.key.localeCompare(b.key));
 const picks=items.filter(x=>x.eligible).slice(0,10).map(x=>x.key);
 const counted=items.reduce((n,i)=>n+i.apps.length,0);
 return {version:nicheVersion,day,country,charts:source.current,positions:source.local.length,counted,catalog:nicheCatalog.length,picks,items};
}
async function storeBrief(db,scope,day){
 const date=nicheDay(day);
 const report=await computeNiches(db,scope.country,date);
 if(!report.positions)throw problem(409,'Chưa có bảng miễn phí cho ngày đã chọn.');
 const body=JSON.stringify(report),id=await hash(body);
 await sql(db,'INSERT OR IGNORE INTO niche_briefs(id,country,data_day,created_at,body) VALUES(?,?,?,?,?)',id,scope.country,date,now(),body).run();
 const saved=await sql(db,'SELECT id,created_at FROM niche_briefs WHERE id=? AND country=? AND data_day=?',id,scope.country,date).first();
 if(!saved)throw problem(500,'Chưa xác nhận được bản lưu.');
 return {id,day:date,country:scope.country,picks:report.picks,positions:report.positions,saved:saved.created_at};
}
async function readBrief(db,scope,day,briefId){
 const country=scope.country;
 if(briefId&&!/^[a-f0-9]{64}$/.test(briefId))throw problem(422,'Mã bản tin không hợp lệ.');
 const dates=await list(db,`SELECT DISTINCT data_day AS day FROM trending_charts WHERE country=? AND collection='top_free'
 AND category IN ('all','games') ORDER BY data_day DESC LIMIT 365`,country);
 const date=nicheDay(day||dates[0]?.day);
 const record=await sql(db,`SELECT * FROM niche_briefs WHERE country=? AND data_day=? ${briefId?'AND id=?':''} ORDER BY created_at DESC,id DESC LIMIT 1`,country,date,...(briefId?[briefId]:[])).first();
 if(briefId&&!record)throw problem(404,'Bản tin không thuộc ngày hoặc quốc gia đang mở.');
 const report=record?JSON.parse(record.body):await computeNiches(db,country,date);
 const [prior,volumes,keywords]=await Promise.all([
   sql(db,'SELECT body FROM niche_briefs WHERE country=? AND data_day=? ORDER BY created_at DESC,id DESC LIMIT 1',country,previousDay(date)).first(),
   list(db,`SELECT * FROM (SELECT *,row_number() OVER(PARTITION BY store,topic ORDER BY created_at DESC,id DESC) AS n
    FROM niche_volume WHERE country=? AND data_day=?) WHERE n=1`,country,date),
   nicheKeywordHistory(db,report)
 ]);
 const prev=prior?JSON.parse(prior.body):null;
 const consistent=prev&&prev.version===report.version&&prev.charts.length===report.charts.length&&report.charts.every(c=>prev.charts.some(p=>p.store===c.store&&p.category===c.category&&p.source===c.source&&p.used===c.used));
 return {...report,dates,id:record?.id||null,saved:record?.created_at||null,previous:consistent?prev.picks:null,volumes,keywords};
}
function projectVolume(observed,lo,hi){
 if(!Number.isSafeInteger(observed)||observed<1||observed>1e10||!Number.isFinite(lo)||!Number.isFinite(hi)||lo<0.01||lo>hi||hi>100)
   throw problem(422,'Nhập số lượt cài nguyên dương và khoảng tỷ trọng từ 0,01% đến 100%, từ thấp đến cao.');
 return {lower:Math.round(observed*100/hi),upper:Math.round(observed*100/lo)};
}
async function volumeForNiche(db,scope,body,day){
 const date=nicheDay(day),topic=nicheByKey(body.key);
 const observed=body.observed,lo=body.low,hi=body.high;
 const estimate=projectVolume(observed,lo,hi);
 const sample=required(body.sample,220,'nguồn số lượt cài'),benchmark=required(body.benchmark,220,'nguồn tỷ trọng');
 if(body.aligned!==true||sample.toLowerCase()===benchmark.toLowerCase())throw problem(422,'Cần hai căn cứ độc lập và xác nhận cùng kỳ, ngách, quốc gia, cửa hàng.');
 const cid=[scope.country,scope.store,topic.key,date];
 const report=await readBrief(db,scope,date,body.briefId);
 if(!report.items.some(i=>i.key===topic.key&&i.apps.some(a=>a.store===scope.store)))throw problem(422,'Chưa có ứng dụng tham chiếu trong kho và ngách này.');
 const facts=[...cid,observed,lo,hi,sample,benchmark],id=await hash(JSON.stringify(facts));
 const result={id,...estimate,from:shiftDay(date,-29),until:date};
 if(body.save===true){
   if(body.previewId!==id)throw problem(409,'Đầu vào đã thay đổi, hãy tính lại.');
   await sql(db,`INSERT OR IGNORE INTO niche_volume(id,country,store,topic,data_day,created_at,observed,share_low,share_high,sample_source,share_source)
    VALUES(?,?,?,?,?,?,?,?,?,?,?)`,id,...cid,now(),observed,lo,hi,sample,benchmark).run();
 }
 return result;
}


async function nicheKeywordHistory(db,report){
 if(!report.items.length)return [];
 const terms=report.items.map(x=>x.term.toLowerCase());
 const hits=await list(db,`SELECT * FROM (
   SELECT id,term_key,store,observed_at,result_json,row_number() OVER(PARTITION BY term_key,store ORDER BY observed_at DESC,id DESC) n
   FROM keyword_scans WHERE country=? AND term_key IN (SELECT value FROM json_each(?)) AND observed_at>=? AND observed_at<?) WHERE n=1`,
   report.country,JSON.stringify(terms),new Date(shiftDay(report.day,-6)+'T00:00:00+07:00').toISOString(),
   new Date(shiftDay(report.day,1)+'T00:00:00+07:00').toISOString());
 return hits.map(hit=>{
  const topic=report.items.find(i=>i.term.toLowerCase()===hit.term_key);
  const seen=new Set();
  const found=JSON.parse(hit.result_json).filter(a=>{if(!a.id||seen.has(a.id))return false;seen.add(a.id);return true;}).slice(0,20);
  const matched=found.filter(a=>matchTopic(a.name,topic.category)?.key===topic.key);
  return {id:hit.id,store:hit.store,key:topic.key,at:hit.observed_at,depth:found.length,count:matched.length,matched};
 });
}
async function probeNiche(db,scope,body,day){
 const date=nicheDay(day);
 if(date!==observedDay(now()))throw problem(409,'Việc quét từ khóa chỉ dùng cho ngày hôm nay.');
 const item=nicheByKey(body.key);
 const term=scope.country==='VN'?item.vi:item.en;
 const report=await readBrief(db,scope,date,body.briefId);
 if(!report.items.some(x=>x.key===item.key))throw problem(422,'Không có ngách tương ứng trong bảng hiện tại.');
 const results=await Promise.all(STORES.map(async store=>{
  try{
   const scan=await saveSearch(db,{...scope,store},term,true);
   return {store,ok:true,count:scan.rows.length,id:scan.id};
  }catch(err){return {store,ok:false,error:err.status?err.message:'Nguồn chưa trả dữ liệu tìm kiếm.'};}
 }));
 return {term,results};
}
function competitionFor(item,report){
 const searches=report.keywords.filter(s=>s.key===item.key);
 const solid=searches.length===2&&searches.every(s=>s.depth===20);
 const supported=item.rare&&solid&&searches.every(s=>s.count>=1&&s.count<=5);
 const crowded=searches.some(s=>s.count>=6);
 const label=crowded?'Nhiều tên khớp khi tìm':supported?'Ít đối thủ trong hai mẫu':item.signal;
 return {supported,crowded,label,searches};
}
function ideaMd(report,item){
 const c=competitionFor(item,report),f=item.pain;
 const estimates=report.volumes.filter(v=>v.topic===item.key);
 const md=mdText;
 const tests=[
  ['Chuẩn bị',item.input,'Thiếu trường bắt buộc phải hiển thị lý do và giữ nội dung đã nhập.'],
  ['Thực hiện',item.action,'Kiểm tra thao tác hợp lệ, hoàn tác và tiếp tục sau khi đóng giữa chừng.'],
  ['Kết quả',item.outcome,'Kết quả vẫn mở được sau khi khởi động lại. Thực hiện hai lần liên tiếp không tạo bản trùng.']
 ];
 return [
  '# '+md(item.name),'','**TAKI App Intelligence 1.6 · Đề xuất kiểm chứng** · '+md(regions[report.country][0])+' · '+report.day,
  '', '## Nhu cầu và giả thuyết','',item.audience+'. '+item.promise,
  '', '## Bằng chứng thị trường','',item.label+' · '+item.score+'/100 điểm ưu tiên · '+item.coverage+'/100 trọng số có dữ liệu. '+c.label+'.',
  '', '| Kho | Ứng dụng | Hạng | Cụm khớp | Mã bảng |','|---|---|---:|---|---|',
  ...item.apps.map(a=>'| '+storeNames[a.store]+' | '+md(a.name)+' | '+a.rank+' | '+md(a.matched)+' | '+md(a.chart_id)+' |'),
  '', 'Có mã ứng dụng tham chiếu xuất hiện tại '+item.places.length+'/'+item.markets+' thị trường theo dõi bảng này. So sánh tối đa 100 vị trí miễn phí mỗi bảng. Tên khớp có thể chỉ sản phẩm phục vụ nhu cầu khác.',
  '', f?'Mô hình phân loại '+f.count+'/'+f.total+' nhận xét của '+md(f.name)+' thuộc chủ đề “'+md(f.topic)+'” ở mức 1–2 sao. Mã mẫu '+md(f.scan)+'. '+(validationIdeas[f.topic]||'Kiểm tra bằng phỏng vấn.'):'Chưa có chủ đề phàn nàn lặp lại đủ căn cứ. Phỏng vấn người dùng trước khi chốt tính năng.',
  '', '## Kiểm tra cạnh tranh và quy mô','',
  'Từ khóa “'+md(item.term)+'”. '+(c.searches.length?c.searches.map(s=>storeNames[s.store]+' có '+s.count+'/'+s.depth+' tên khớp, lượt quét '+md(s.id)+'.').join(' '):'Chưa thu thập mẫu tìm kiếm trong 7 ngày.'),
  '', 'Cần kiểm tra thủ công các đối thủ có cùng tác vụ, mô hình thu phí và nhóm khách hàng. Sự xuất hiện trong bảng không đo được tổng lượt cài.',
  '', ...(estimates.length?estimates.map(v=>{const bounds=projectVolume(v.observed,v.share_low,v.share_high);return '- '+storeNames[v.store]+' · Kịch bản 30 ngày kết thúc '+report.day+' ước tính '+bounds.lower+'–'+bounds.upper+' lượt cài mới theo '+v.observed+' lượt quan sát chia cho tỷ trọng '+v.share_low+'–'+v.share_high+'%. Hai căn cứ do người dùng nhập là '+md(v.sample_source)+' và '+md(v.share_source)+'.';}):['Chưa có dữ liệu độc lập về lượt cài mới và tỷ trọng mẫu để ước tính dung lượng ngách.']),
  '', '## Luồng thử nghiệm','', '| Bước | Yêu cầu | Nghiệm thu |','|---|---|---|',...tests.map(t=>'| '+t.join(' | ')+' |'),
  '', '## Kế hoạch đo','', 'Mời 10 người đúng nhóm mục tiêu. Đo lần đầu không có hướng dẫn, thời lượng, điểm bỏ dở và lý do. Đạt vòng đầu khi ít nhất 7/10 người có thể '+item.goal+'. Với 4–6 người, sửa thao tác gây khó nhất. Dưới 4 người thì xem lại giả thuyết.',
  '', 'Thử nghiệm thu phí sau khi kiểm chứng tác vụ. '+item.price+' Đo số người xem gói và chọn tìm hiểu. Chưa thu tiền trong bản thử.',
  '', '## Yêu cầu triển khai','', 'Dựng bản thử di động có ba bước trên với dữ liệu mẫu tự tạo. Lưu tiến trình cục bộ theo phiên bản. Tách dữ liệu tham chiếu khỏi mã thực thi. Xử lý trạng thái rỗng, lỗi lưu, mất mạng và mở lại. Ghi các sự kiện bắt đầu, hoàn tất, hủy với thời lượng, không thu nội dung cá nhân. Bàn giao hướng dẫn chạy và kiểm thử từng tiêu chí.',
  '', 'Nguồn nội bộ · '+report.version+' · '+(report.id||'Kết quả xem trực tiếp')+'.',''
 ].join('\n');
}
async function nicheExport(db,scope,body,day,save=false){
 const report=await readBrief(db,scope,day,body.briefId);
 const item=report.items.find(t=>t.key===body.key);
 if(!item)throw problem(404,'Chưa có bằng chứng cho ý tưởng này.');
 const markdown=ideaMd(report,item),id=await hash(markdown),first=item.apps[0];
 if(save){
   if(body.previewId!==id)throw problem(409,'Bằng chứng đã thay đổi. Mở lại bản xem trước để lưu.');
   await sql(db,`INSERT OR IGNORE INTO project_specs(id,store,country,app_id,chart_id,title,created_at,evidence,settings,markdown)
     VALUES(?,?,?,?,?,?,?,?,?,?)`,id,first.store,scope.country,first.id,first.chart_id,item.name,now(),
     JSON.stringify({item,version:report.version,digest:report.id,charts:report.charts}),JSON.stringify({key:item.key,source:'niches'}),markdown).run();
 }
 return {id,markdown,filename:'TAKI_'+item.key+'_'+report.country+'_'+report.day+'.md',title:item.name,store:first.store};
}
function publicNiches(report){
 for(const item of report.items){
  const c=competitionFor(item,report);
  item.competition=c.label;item.supported=c.supported;item.crowded=c.crowded;
 }
 report.volumes=report.volumes.map(v=>({...v,...projectVolume(v.observed,v.share_low,v.share_high)}));
 return report;
}


async function dailyIdeasMd(db,scope,body,day){
 const report=publicNiches(await readBrief(db,scope,day,body.briefId));
 const ideas=report.items.filter(x=>report.picks.includes(x.key));
 const md=mdText;
 const content=[
  '# TAKI · '+ideas.length+' ý tưởng ứng dụng tại '+md(regions[report.country][0]),'',
  '**Bản tin ngày '+report.day+' · App Store và Google Play · Miễn phí**','',
  'Đã đọc '+report.positions+' vị trí từ '+report.charts.length+' bảng. Khớp '+report.counted+' vị trí với '+report.items.length+'/'+report.catalog+' nhóm theo tên. Một ứng dụng có thể xuất hiện trên nhiều bảng. Các ý tưởng dưới đây là giả thuyết sản phẩm cần thử.',
  '', '## Danh sách ưu tiên','',
  '| Ưu tiên | Ý tưởng | Ngách tham chiếu | iOS | Android | Điểm | Tín hiệu |','|---:|---|---|---:|---:|---:|---|',
  ...ideas.map((i,n)=>'| '+(n+1)+' | '+i.name+' | '+i.label+' | '+i.shops[0].entries+' | '+i.shops[1].entries+' | '+i.score+' | '+i.competition+' |'),
  '', 'Hai cột iOS và Android đếm tên khớp trong 100 vị trí, không đo tổng số đối thủ. Điểm ưu tiên nghiên cứu dùng thang 100. Khi bằng điểm, ưu tiên ngách có ứng dụng đứng hạng cao hơn.','',
  ...ideas.flatMap((i,n)=>{
    const f=i.pain;
    const keywords=report.keywords.filter(s=>s.key===i.key);
    const volumes=report.volumes.filter(v=>v.topic===i.key);
    const sample=i.shops.map(s=>{const a=i.apps.find(x=>x.store===s.store);return storeNames[s.store]+' · '+md(a.name)+' (hạng '+a.rank+')';});
    return ['## '+(n+1)+'. '+i.name,'','**Khách hàng** · '+i.audience+'.','',i.promise,'',
     '**Đối chiếu** · '+sample.join(' và ')+'. Đã đo '+i.coverage+'/100 trọng số. Các mã khớp xuất hiện ở '+i.places.length+'/'+i.markets+' thị trường đã có cùng loại bảng.',
     '',f?'Mô hình gắn chủ đề “'+md(f.topic)+'” cho '+f.count+'/'+f.total+' nhận xét của '+md(f.name)+' ở mức 1–2 sao. '+(validationIdeas[f.topic]||'Kiểm tra thêm.'):'Chưa có bằng chứng về phàn nàn lặp lại từ mẫu đủ lớn.',
     '', '1. '+i.input,'2. '+i.action,'3. '+i.outcome,'',
     '**Phép thử** · Cho 10 người dùng thử, kiểm tra ít nhất 7 người có thể '+i.goal+'. '+i.price,'',
     '**Kiểm tra bổ sung** · Từ khóa “'+md(i.term)+'”. '+(keywords.length?keywords.map(s=>storeNames[s.store]+' có '+s.count+'/'+s.depth+' tên khớp.').join(' '):'Chưa có mẫu tìm kiếm trong 7 ngày.')+' Mở các ứng dụng và so sánh tác vụ chính trước khi chọn đối thủ.',
     '',...volumes.map(v=>'Kịch bản '+storeNames[v.store]+' ước tính '+v.lower+'–'+v.upper+' lượt cài mới trong 30 ngày từ '+v.observed+' lượt quan sát và tỷ trọng '+v.share_low+'–'+v.share_high+'% theo dữ liệu tự nhập.'),''
    ];
  }),
  '## Cách đọc kết quả','',
  '- Mỗi nhóm cần tên khớp trên cả hai bảng cùng loại đủ 100 vị trí và có ít nhất một app trong Top 50. Hai nhóm bảng được xét độc lập là Tổng hợp và Trò chơi.',
  '- Điểm tối đa gồm vị trí 35, có mặt ở hai kho 20, ít tên khớp 20, độ phủ 10, phàn nàn lặp lại 10 và tăng hạng 5. Thiếu dữ liệu không cộng điểm.',
  '- Nhãn ít app chỉ dùng khi mỗi kho khớp 1–3 tên và đều có app trong Top 50. Để xác nhận tín hiệu trên tìm kiếm, mỗi kho cần 1–5 tên khớp trên đủ 20 kết quả. Thuật toán dùng từ điển tên, có thể bỏ sót hoặc gán nhầm.',
  '- Lượt cài cần có số liệu độc lập cùng kỳ. Thứ hạng không xác định doanh thu hoặc tổng lượng người dùng. Không coi ý tưởng là nhu cầu đã được xác thực.',
  '', '## Bảng nguồn','',...report.charts.map(c=>'- '+storeNames[c.store]+' · '+categoryMap[c.category][0]+' · '+c.used+' vị trí · '+md(c.id)),
  '', 'TAKI App Intelligence 1.6 · '+(report.id||'Xem trực tiếp')+'.',''
 ];
 return {filename:'TAKI_Y_tuong_'+report.country+'_'+report.day+'.md',markdown:content.join('\n')};
}

