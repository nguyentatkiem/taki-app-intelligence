// Intent classification runs locally. Facts are calculated by the selected handler.
const skills = {
  rival: ['phân tích hồ sơ đối thủ','đối thủ kiếm tiền thế nào và nên thử gì','lịch sử cập nhật của ứng dụng','hồ sơ đối thủ','phân tích chiến lược khác biệt'],
  niches: ['ngách nào ít cạnh tranh','mười ý tưởng hôm nay','ý tưởng ứng dụng mỗi ngày','tìm thị trường ngách','top 10 ý tưởng','ngách và ý tưởng'],
  leader: ['ứng dụng nào đứng đầu bảng hôm nay','cho tôi xem top app dẫn đầu','xếp hạng cao nhất','top apps now'],
  rank: ['ứng dụng xếp thứ mấy','hạng của ứng dụng này','đứng ở vị trí bao nhiêu','tìm hạng của'],
  trend: ['app nào tăng nhanh nhất hôm nay','xu hướng tăng giảm hạng','mới vào bảng','ứng dụng tụt hạng'],
  hunter: ['săn cơ hội','chấm điểm cơ hội','top app nên nghiên cứu','ứng dụng nào đáng nghiên cứu nhất','ưu tiên làm app nào','ngách nào đáng thử'],
  opportunity: ['cơ hội sản phẩm nào đáng thử','ngách tiềm năng','ứng dụng nào mới phát hành','app mới ra mắt dưới 90 ngày'],
  competitor: ['so sánh các đối thủ','các đối thủ cạnh tranh đang ở đâu','đối thủ nào đứng gần nhất'],
  aso: ['từ khóa aso','vị trí tìm kiếm theo từ khóa','từ khoá đã theo dõi'],
  review: ['khách hàng phàn nàn về gì','đánh giá thấp sao nhận xét','review người dùng','người dùng chê gì nhất'],
  product: ['đề xuất tính năng','thử nghiệm cải thiện sản phẩm','nên làm gì cho app này','nên xây dựng sản phẩm nào'],
  monetization: ['xếp hạng doanh thu cao','kiếm tiền như thế nào','ứng dụng thu phí','bảng trả phí và doanh thu'],
  game: ['game nào đang dẫn đầu','trò chơi nào phổ biến','top game miễn phí'],
  design: ['ảnh chụp màn hình','thiết kế giao diện ui','ảnh giới thiệu ứng dụng'],
  ceo: ['tóm tắt thị trường cho tôi','bản tin sáng cho ceo','tổng quan thị trường'],
  countries: ['có mặt ở bao nhiêu quốc gia','thứ hạng các nước','so sánh nhiều thị trường','quốc gia nào có hạng cao nhất']
};
function simplify(text){
 return String(text||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replaceAll('đ','d').replace(/[^a-z0-9\p{L}]+/gu,' ').trim();
}
function features(text){
 const words=simplify(text).split(' ').filter(Boolean);
 return new Set([...words,...words.slice(1).map((w,i)=>words[i]+' '+w)]);
}
const examples=Object.entries(skills).flatMap(([key,phrases])=>phrases.map(p=>({key,terms:features(p)})));
const weights=new Map();
for(const {terms} of examples)for(const w of terms)weights.set(w,(weights.get(w)||0)+1);
function classifyQuestion(text){
 const words=features(text);
 let best=0,intent=null;
 for(const example of examples){
   let similarity=0;
   for(const term of words)if(example.terms.has(term))similarity+=Math.log(1+examples.length/weights.get(term))*(term.includes(' ')?2:1);
   similarity/=Math.sqrt(Math.max(words.size,1)*example.terms.size);
   if(similarity>best){best=similarity;intent=example.key;}
 }
 return best>=0.46?intent:null;
}
function findNamedApp(rows,question){
 const padded=' '+simplify(question)+' ';
 return rows.filter(a=>simplify(a.name).length>2&&padded.includes(' '+simplify(a.name)+' ')).sort((a,b)=>b.name.length-a.name.length)[0];
}
function chartInfo(chart){
 return {id:chart.id,day:chart.data_day,store:chart.store,country:chart.country,category:chart.category,collection:chart.collection,source:chart.source,depth:chart.depth};
}
function compareText(a){return a.delta===null?'chưa có hạng đối chiếu':a.delta===0?'giữ hạng':(a.delta>0?'tăng ':'giảm ')+Math.abs(a.delta)+' bậc';}
const validationIdeas={
 'Đăng nhập':'Đo tỷ lệ hoàn tất đăng nhập trước và sau khi đơn giản hóa xác thực.',
 'Quảng cáo':'So sánh hai vị trí đặt quảng cáo và đo tỷ lệ hoàn tất phiên.',
 'Thanh toán':'Đo tỷ lệ hiểu đúng giá và hoàn tất quy trình thanh toán mẫu.',
 'Trải nghiệm':'Đo thời gian hoàn thành tác vụ đầu tiên trên hai cách bố trí.',
 'Tính năng':'Chọn một yêu cầu thường gặp, dựng bản mẫu và quan sát người dùng thử.',
 'Hiệu năng':'Đo thời gian khởi động, tỷ lệ thoát và số lỗi trên hai cấu hình máy.'
};
async function reviewAnalysis(db,scope,app,intent,day){
 const row=await sql(db,`SELECT * FROM review_scans WHERE store=? AND country=? AND app_id=?
   AND observed_at<? ORDER BY observed_at DESC LIMIT 1`,scope.store,scope.country,app.id,
   new Date(Date.parse(day+'T00:00:00+07:00')+86400e3).toISOString()).first();
 if(!row)return {text:'Chưa có mẫu nhận xét đến ngày đã chọn. Mở Đánh giá để lấy một mẫu cho '+app.name+'.',next:'reviews'};
 const reviews=JSON.parse(row.result_json),low=reviews.filter(r=>r.stars<=2);
 const counts=new Map();
 for(const review of low)counts.set(review.topic,(counts.get(review.topic)||0)+1);
 const ordered=[...counts].filter(([name])=>name!=='Chưa rõ').sort((a,b)=>b[1]-a[1]);
 const topic=ordered[0];
 let text=`${app.name} có ${low.length}/${reviews.length} nhận xét 1–2 sao trong mẫu đã lấy.`;
 if(topic)text+=` Chủ đề được nhận diện nhiều nhất là “${topic[0]}” với ${topic[1]}/${low.length} nhận xét thấp sao. ${counts.get('Chưa rõ')||0} nhận xét thấp sao chưa phân loại được.`;
 else text+=' Chưa đủ cơ sở chọn một chủ đề.';
 if(intent==='product'&&topic)text+=' Hướng thử nghiệm đề xuất: '+validationIdeas[topic[0]];
 return {text,reviewRef:row.id,observed:row.observed_at,next:'reviews',samples:low.filter(r=>r.topic===topic?.[0]).slice(0,2).map(r=>r.text.slice(0,180))};
}
async function askMarket(db,scope,body,day){
 const question=required(body.question,360,'câu hỏi'),q=simplify(question);
 const intent=Object.hasOwn(skills,body.intent)?body.intent:classifyQuestion(question);
 const dataset=await market(db,scope,day);
 if(!dataset.chart)return {text:'Hãy thu thập bảng này trước khi đặt câu hỏi.',references:[],items:[]};
 const {chart,prior,rows}=dataset;
 const selected=rows.find(a=>a.id===body.appId);
 const target=findNamedApp(rows,question)||selected||rows[0];
 const references=[chartInfo(chart)];
 const respond=(text,items=[],extra={})=>({intent,text,items:items.map(a=>({id:a.id,rank:a.rank,name:a.name,delta:a.delta})),references,...extra});
 const requested=q.match(/\btop (\d{1,3})\b/);
 const limit=Math.max(1,Math.min(10,Number(requested?.[1])||5));
 if(/\b(luot tai|luot cai|downloads|bao nhieu tien|bao nhieu usd|uoc tinh doanh thu|revenue|doanh thu cua|kiem duoc|doanh thu bao nhieu|bao nhieu doanh thu)\b/.test(q)){
  return respond('Kho dữ liệu hiện có vị trí xếp hạng. Số lượt tải và số tiền thu về cần dữ liệu đo lường độc lập.');
 }
 if(intent==='rank'||(!intent&&findNamedApp(rows,question))){
   const named=findNamedApp(rows,question);
   if(!named&&!/ung dung nay|app nay|dang chon|vi tri hien tai|^xep thu may$/.test(q))return respond('Chưa nhận diện được tên app trong bảng. Chọn ứng dụng ở đầu khung hoặc tìm trên cửa hàng.');
   if(prior)references.push(chartInfo(prior));
   return respond(`${target.name} đứng hạng #${target.rank}, ${compareText(target)}.`,[target]);
 }
 if(intent==='review'||intent==='product'){
  const output=await reviewAnalysis(db,scope,target,intent,chart.data_day);
  return respond(output.text,[target],output);
 }
 if(intent==='trend'){
  if(!prior)return respond('Cần hai ngày liên tiếp cùng nguồn, thị trường, loại bảng và danh mục để tính biến động. Bảng hiện có '+chart.depth+' vị trí.');
  references.push(chartInfo(prior));
  const drop=/giam|tut|rot/.test(q),fresh=/moi vao/.test(q);
  const list=fresh?rows.filter(a=>a.entered):rows.filter(a=>drop?a.delta<0:a.delta>0).sort((a,b)=>drop?a.delta-b.delta:b.delta-a.delta);
  return respond(`Có ${list.length} ứng dụng ${fresh?'mới vào trong độ sâu chung':drop?'giảm hạng':'tăng hạng'} so với ngày ${prior.data_day}.`,list.slice(0,limit));
 }
 if(intent==='rival'){
  const result=await rivalReport(db,scope,day,{appId:target.id});
  const facts=result.signals.map(s=>s.name+' · '+s.value).join('. ');
  const detail=result.profile?'Theo dữ liệu lấy ngày '+result.evidence.day+', có '+result.history.length+' phiên bản được ghi nhận và '+result.profile.assets.length+' ảnh. '+(facts||'Thiếu dấu hiệu về cách kiếm tiền')+'.':'Chọn Lấy hồ sơ để cập nhật phiên bản, bộ ảnh và giá tải.';
  return respond(target.name+' · '+detail+' '+result.idea.why+' Đề xuất thử nghiệm. '+result.idea.idea,[target],{next:'rivals',snapshot:result.evidence?.id||null});
 }
 if(intent==='niches'){
  const report=publicNiches(await readBrief(db,scope,chart.data_day));
  const picks=report.items.filter(i=>report.picks.includes(i.key));
  const matches=picks.filter(i=>i.rare&&!i.crowded);
  const top=(q.includes('canh tranh')?matches:picks).slice(0,3);
  const text=top.map(i=>i.name+' ('+i.label+', '+i.score+'/100)').join(' · ');
  return respond('Bảng miễn phí của hai kho tại '+regions[scope.country][0]+' ngày '+report.day+' có '+picks.length+' ý tưởng ưu tiên. '+matches.length+' ngách có ít tên khớp ở Top 100 sau bước lọc. Đã đối chiếu được hai mẫu tìm kiếm đạt tiêu chí cho '+matches.filter(i=>i.supported).length+' ngách. '+(text||'Chưa có nhóm đủ dữ liệu.')+' Cần kiểm tra đối thủ thực tế.',[],{references:report.charts.map(chartInfo),next:'niches'});
 }
 if(intent==='hunter'||(intent==='opportunity'&&!/90|moi phat hanh|moi ra mat/.test(q))){
  const research=await hunt(db,scope,chart.data_day);
  if(research.chart?.id!==chart.id)throw problem(409,'Bảng đã đổi, hãy đặt lại câu hỏi.');
  const focus=research.items.slice(0,limit);
  const lead=focus[0],fb=lead.feedback;
  const note=fb?.count>=3?'Mô hình gắn '+fb.count+'/'+fb.total+' nhận xét trong mẫu với chủ đề “'+fb.topic+'” ở mức 1–2 sao.':'Cần thu thập thêm nhận xét trước khi kết luận về điểm yếu.';
  return respond('Ưu tiên khảo sát '+lead.name+' với '+lead.score+'/100 điểm. Đã đo được '+lead.coverage+'/100 trọng số. '+note+' Điểm dùng để chọn thứ tự nghiên cứu.',[],{
   items:focus.map(a=>({id:a.id,rank:a.rank,name:a.name,score:a.score,coverage:a.coverage})),next:'hunter'
  });
 }
 if(intent==='opportunity'){
  const known=rows.filter(a=>a.released),cutoff=Date.parse(chart.data_day);
  const young=known.filter(a=>{const age=(cutoff-Date.parse(a.released))/86400e3;return age>=0&&age<90;});
  return respond(`Có ngày phát hành cho ${known.length}/${chart.depth} app. ${young.length} app dưới 90 ngày tuổi. Hãy kiểm tra chất lượng và nhu cầu qua đánh giá thấp sao.`,young.slice(0,limit));
 }
 if(intent==='competitor'){
   const nearest=rows.filter(a=>a.id!==target.id).sort((a,b)=>Math.abs(a.rank-target.rank)-Math.abs(b.rank-target.rank)).slice(0,4);
   return respond('Những app có hạng sát '+target.name+' nhất trong cùng bảng. Cần xem lại nhóm người dùng trước khi chọn đối thủ trực tiếp.',[target,...nearest]);
 }
 if(intent==='countries'){
   const items=await crossMarket(db,scope,target.id,chart.data_day);
   const matches=items.filter(a=>a.rank!==null&&a.day===chart.data_day);
   return respond(`${target.name} xuất hiện tại ${matches.length}/${items.filter(a=>a.day===chart.data_day).length} thị trường đã có cùng ngày. ${matches.slice(0,10).map(m=>regions[m.country][0]+' #'+m.rank).join(' · ')}`,[target],{spread:matches.slice(0,10)});
 }
 if(intent==='aso'){
   const keywords=await list(db,`WITH ranked AS (SELECT *,row_number() OVER (PARTITION BY term_key ORDER BY observed_at DESC) AS rn
    FROM keyword_scans WHERE store=? AND country=? AND observed_at<?) SELECT term,result_json,id FROM ranked WHERE rn=1 ORDER BY observed_at DESC LIMIT 20`,
   scope.store,scope.country,new Date(Date.parse(chart.data_day+'T00:00:00+07:00')+86400e3).toISOString());
   const ranks=keywords.map(k=>{const results=JSON.parse(k.result_json),rank=rankOf(results,target.id);return {term:k.term,rank,depth:results.length,id:k.id};});
   return respond(ranks.length?target.name+' · '+ranks.map(r=>r.term+(r.rank?' #'+r.rank:' chưa thấy trong '+r.depth+' kết quả')).join(' · '):'Hãy lưu một lượt quét từ khóa cho thị trường này.',[target],{next:'keywords',keywords:ranks});
 }
 if(intent==='design')return respond('Mở ảnh giới thiệu của '+target.name+' để đối chiếu trình tự ảnh, lời hứa đầu tiên và màn hình sản phẩm.',[target],{next:'creative'});
 if(intent==='game'||intent==='monetization'){
   const related={...scope,category:intent==='game'?'games':scope.category,collection:intent==='game'?'top_free':/tra phi/.test(q)?'top_paid':'top_grossing'};
   const head=await findHead(db,related,chart.data_day);
   if(!head)return respond('Chưa có bảng '+collections[related.collection][0]+' · '+categoryMap[related.category][0]+' cùng ngày.',[],{related});
   const items=await entries(db,head.id);
   references.splice(0,1,chartInfo(head));
   return respond(`Dẫn đầu bảng ${collections[related.collection][0]} · ${categoryMap[related.category][0]}. ${intent==='monetization'?'Đây là vị trí tương đối. Doanh thu bằng tiền chưa có trong nguồn.':''}`,items.slice(0,limit),{related});
 }
 if(intent==='leader')return respond(`Dẫn đầu ${chart.depth} vị trí quan sát được tại ${regions[scope.country][0]}.`,rows.slice(0,limit));
 if(intent==='ceo'){
   if(prior)references.push(chartInfo(prior));
   const summary=prior?`Có ${rows.filter(a=>a.delta>0).length} app tăng, ${rows.filter(a=>a.delta<0).length} app giảm và ${rows.filter(a=>a.entered).length} app mới vào bảng.`:'Chưa có ngày liền trước để tính biến động.';
   return respond(`${storeNames[scope.store]} · ${regions[scope.country][0]} có ${chart.depth} vị trí. ${summary}`,rows.slice(0,3));
 }
 return respond('Tôi có thể tra hạng, so sánh thị trường, đọc nhận xét và tìm cơ hội từ dữ liệu đã lưu. Hãy chọn một câu hỏi gợi ý.');
}
