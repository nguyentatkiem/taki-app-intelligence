// Store, market and ID form the identity. A cross-store name match is not evidence of a common app.
const rivalKey='store=? AND country=? AND app_id=?';
const rivalArgs=(scope,id)=>[scope.store,scope.country,id];
const localMidnight=day=>new Date(day+'T00:00:00+07:00').toISOString();
async function knownRival(db,scope,id,day){
 const args=rivalArgs(scope,id),cutoff=localMidnight(shiftDay(day,1));
 const row=await sql(db,`SELECT e.title,e.publisher,e.image,c.data_day,c.id AS chart_id
 FROM trending_chart_entries e JOIN trending_charts c ON e.chart_id=c.id WHERE c.store=? AND c.country=? AND e.app_id=? AND c.data_day<=?
 ORDER BY c.data_day DESC,COALESCE(c.source_updated,c.observed_at) DESC,c.observed_at DESC,c.id DESC LIMIT 1`,...args,day).first();
 if(row)return row;
 const found=await sql(db,'SELECT title FROM found_apps WHERE '+rivalKey+' AND captured<?',...args,cutoff).first();
 if(!found)throw problem(404,'Chưa có bằng chứng cho app ở thị trường và ngày này. Hãy chọn trong bảng hoặc tìm trên cửa hàng.');
 return found;
}
async function watchRival(db,scope,body){
 const id=validId(scope.store,body.appId);
 if(typeof body.enabled!=='boolean')throw problem(422,'Chọn bật hoặc dừng cập nhật.');
 const entry=await knownRival(db,scope,id,observedDay(now()));
 await sql(db,`INSERT INTO rival_monitors(store,country,app_id,title,enabled,changed_at)
 VALUES(?,?,?,?,?,?) ON CONFLICT(store,country,app_id) DO UPDATE SET title=excluded.title,enabled=excluded.enabled,changed_at=excluded.changed_at`,
  ...rivalArgs(scope,id),entry.title,Number(body.enabled),now()).run();
 return {id,enabled:body.enabled};
}
async function rivalPlan(db){
 const day=observedDay(now());
 const items=await list(db,`SELECT w.store,w.country,w.app_id AS appId FROM rival_monitors w WHERE w.enabled=1 AND NOT EXISTS
 (SELECT 1 FROM rival_snapshots r WHERE r.store=w.store AND r.country=w.country AND r.app_id=w.app_id AND r.data_day=?)
 ORDER BY w.changed_at,w.store,w.app_id`,day);
 return {day,items};
}
async function captureListing(db,scope,body,day,explicitlyTracked=false){
 const id=validId(scope.store,body.appId),date=observedDay(now());
 if(day&&day!==date)throw problem(409,'Chỉ cập nhật hồ sơ cho ngày hiện tại.');
 if(!explicitlyTracked)await knownRival(db,scope,id,date);
 const args=rivalArgs(scope,id);
 const last=await sql(db,'SELECT id,observed_at,origin FROM rival_snapshots WHERE '+rivalKey+' AND data_day=? ORDER BY observed_at DESC LIMIT 1',...args,date).first();
 if(last&&Date.now()-Date.parse(last.observed_at)<6*3600e3)return {id:last.id,cached:true,appId:id,day:date,origin:last.origin};
 let info,origin='direct';
 if(body.file){
  const item=body.file;
  if(item.id!==id||item.store!==scope.store||item.country!==scope.country||item.sourceUrl!==storePage(scope,id)||
    !Array.isArray(item.assets)||!Array.isArray(item.releases)||!item.releases.length||
    !Number.isFinite(Date.parse(item.captured))||observedDay(item.captured)!==date||Date.parse(item.captured)>Date.now()+300000)
    throw problem(422,'Dữ liệu nhập cần khớp mã app, kho, nước và ngày lấy hồ sơ.');
  info=sanitizeListing({...item,source:storeNames[scope.store]},scope,id);
  if(!info.releases.length)throw problem(422,'Không đọc được phiên bản trong tệp.');
  info.subscriptionMention=item.subscriptionMention===true;
  origin='file';
 }else info=await loadPublicListing(scope,id);
 if(!info.releases.length&&!info.assets.length&&!info.price&&!info.iap&&!info.ads)throw problem(502,'Nguồn thiếu dữ liệu hồ sơ, giữ nguyên bản trước.');
 const stamp=now(),capturedDay=observedDay(stamp);
 if(capturedDay!==date)throw problem(409,'Đã chuyển ngày, hãy thử lại trên bảng mới.');
 const payload=JSON.stringify(info),key=await hash(JSON.stringify([args,date,origin,payload]));
 await sql(db,`INSERT OR IGNORE INTO rival_snapshots(id,store,country,app_id,data_day,observed_at,origin,profile)
 VALUES(?,?,?,?,?,?,?,?)`,key,...args,date,stamp,origin,payload).run();
 const stored=await sql(db,'SELECT id FROM rival_snapshots WHERE id=?',key).first();
 if(!stored)throw problem(500,'Chưa kiểm tra được bản lưu hồ sơ.');
 return {id:stored.id,appId:id,origin,day:date,cached:false};
}
function releaseDiff(current,before){
 const changes=[];
 if(!before)return changes;
 const fields=[['title','Tên'],['publisher','Nhà phát hành'],['subtitle','Mô tả ngắn'],['price','Giá tải'],['iap','Mua trong app'],['ads','Quảng cáo']];
 for(const [field,label] of fields){
  const a=current[field],b=before[field];
  if(a&&b&&a!==b)changes.push({label,from:b,to:a});
 }
 if(current.assets.length&&before.assets.length){
   const urls=a=>a.assets.map(p=>p.url);
   const cur=urls(current),old=urls(before);
   const updated=cur.filter((url,i)=>url!==old[i]).length;
   if(updated||cur.length!==old.length)changes.push({label:'Bộ ảnh',from:old.length+' ảnh',to:cur.length+' ảnh · '+updated+' vị trí có URL mới'});
 }
 return changes;
}
function rivalTimeline(records){
 const history=[],updates=[],seen=new Set();
 for(let n=0;n<records.length;n++){
  const row=records[n],data=row.profile,older=records[n+1]?.profile;
  for(const release of data.releases){
   if(seen.has(release.version))continue;
   seen.add(release.version);
   history.push({...release,seenOn:row.data_day,source:data.source,snapshot:row.id});
  }
  const changes=releaseDiff(data,older),version=data.releases[0]?.version,oldVersion=older?.releases[0]?.version;
  if(oldVersion&&version&&oldVersion!==version)changes.unshift({label:'Phiên bản',from:oldVersion,to:version});
  if(changes.length)updates.push({at:row.observed_at,before:records[n+1].observed_at,changes});
 }
 history.sort((a,b)=>(b.updated||b.seenOn).localeCompare(a.updated||a.seenOn));
 const dates=history.filter(x=>x.updated).map(x=>Date.parse(x.updated));
 const gaps=dates.slice(1).map((t,i)=>(dates[i]-t)/dayMilliseconds).filter(x=>x>=0).sort((a,b)=>a-b);
 const n=gaps.length;
 return {history,updates,median:n>=2?Math.round(5*(gaps[Math.floor((n-1)/2)]+gaps[Math.floor(n/2)]))/10:null};
}
async function rivalKeywords(db,scope,day,id,peer){
 // Use two distinct scan days per term. A missing ID remains outside the measured sample.
 const rows=await list(db,`WITH dated AS (
  SELECT *,date(observed_at,'+7 hours') AS d,
   row_number() OVER(PARTITION BY term_key,date(observed_at,'+7 hours') ORDER BY observed_at DESC,id DESC) AS pos
  FROM keyword_scans WHERE store=? AND country=? AND observed_at>=? AND observed_at<?),
 ranked AS (SELECT *,row_number() OVER(PARTITION BY term_key ORDER BY d DESC) AS rev FROM dated WHERE pos=1),
 terms AS (SELECT term_key FROM ranked WHERE rev=1 ORDER BY observed_at DESC,term_key LIMIT 50)
 SELECT id,term_key,term,d,observed_at,result_json,rev FROM ranked WHERE rev<=2 AND term_key IN (SELECT term_key FROM terms) ORDER BY observed_at DESC,term_key`,
 scope.store,scope.country,localMidnight(shiftDay(day,-29)),localMidnight(shiftDay(day,1)));
 return rows.filter(x=>x.rev===1).map(row=>{
  const earlier=rows.find(x=>x.term_key===row.term_key&&x.rev===2);
  const data=JSON.parse(row.result_json);
  const rank=rankOf(data,id),prior=earlier?rankOf(JSON.parse(earlier.result_json),id):null;
  return {id:row.id,term:row.term,at:row.observed_at,depth:data.length,rank,prior,priorDay:earlier?.d||null,
    delta:rank!=null&&prior!=null?prior-rank:null,peerRank:peer?rankOf(data,peer):null};
 });
}
function businessSignals(profile){
 if(!profile)return [];
 const out=[];
 if(profile.price)out.push({name:'Giá tải',value:profile.price,source:'Giá niêm yết'});
 if(profile.iap)out.push({name:'Mua trong ứng dụng',value:profile.iap,source:'Thông tin cửa hàng'});
 if(profile.ads)out.push({name:'Quảng cáo',value:profile.ads,source:'Nhãn cửa hàng'});
 if(profile.subscriptionMention)out.push({name:'Thuê bao',value:'Có nhắc tới đăng ký định kỳ',source:'Trong mô tả, cần kiểm tra gói'});
 return out;
}
function rivalStrategy(app,profile,feedback,keys,peer,category,country){
 const type=matchTopic(app.name,category)||matchTopic(app.name,'all')||matchTopic(app.name,'games');
 const model=type?nicheByKey(type.key):null;
 const sample=feedback?.total>=10&&feedback.count>=3?feedback:null;
 const gap=keys.find(k=>k.peerRank!=null&&(k.rank===null||k.rank>k.peerRank));
 const ahead=keys.find(k=>k.rank!=null&&k.peerRank!=null&&k.rank<k.peerRank);
 const term=gap?.term||keys.find(x=>x.rank!=null)?.term||(model?(country==='VN'?model.vi:model.en):app.name);
 const feature=sample?validationIdeas[sample.topic]:null;
 const hypothesis=feature|| (profile?.ads?'Thử cho người mới hoàn thành tác vụ chính trước khi thấy lời mời xem quảng cáo.':
    profile?.iap?'Thử cho người dùng hoàn tất một tác vụ miễn phí, sau đó hiển thị giá và giá trị tăng thêm.':'Đo thời gian tới kết quả đầu tiên, thử một luồng ít bước hơn.');
 const why=sample?sample.count+'/'+sample.total+' nhận xét của app thuộc chủ đề “'+sample.topic+'” ở mức 1–2 sao.':
   'Chưa đủ phản hồi cùng chủ đề để kết luận về một điểm yếu. Hãy quan sát người dùng trước khi quyết định.';
 const aso=gap?'Ở từ khóa “'+gap.term+'”, '+peer.name+' đứng #'+gap.peerRank+' và app này '+(gap.rank?'đứng #'+gap.rank:'vắng trong '+gap.depth+' kết quả')+'.':
    ahead?'Ở từ khóa “'+ahead.term+'”, app chính đứng #'+ahead.rank+', cao hơn '+peer.name+' ở #'+ahead.peerRank+'. Hãy thử một cụm từ dài hơn theo cùng nhu cầu.':
    'Chưa có đủ vị trí để kết luận về lợi thế từ khóa trong mẫu.';
 return {name:model?.name||'Thử nghiệm luồng ngắn',audience:model?.audience||'Người mới làm tác vụ chính của ứng dụng',
  idea:model?.promise||'Cho người dùng tạo kết quả đầu tiên trước khi yêu cầu thiết lập nâng cao.',why,hypothesis,term,aso,
  experiment:'Dựng hai bản thử cùng nhiệm vụ, thay đổi một yếu tố. Mời 10 người thử bản mới và ghi lại các lần cần trợ giúp.',
  pass:'Mục tiêu thử ban đầu là ít nhất 7/10 người có thể '+(model?.goal||'hoàn thành tác vụ chính trong ba phút')+'.',
  stop:'Nếu dưới 4/10 người hoàn tất, xem lại nhu cầu. Nếu đạt 4–6 người, sửa bước khó nhất và thử lại.',
  pricing:model?.price||'Chỉ hỏi mức sẵn sàng trả phí sau khi người thử đã trải nghiệm giá trị chính.',
  topic:model?.key||null};
}
async function rivalReport(db,scope,day,body){
 const id=validId(scope.store,body.appId),date=nicheDay(day),args=rivalArgs(scope,id);
 const [known,chart,records,review,monitor,tracked]=await Promise.all([
  knownRival(db,scope,id,date),findHead(db,scope,date),
  list(db,'SELECT * FROM rival_snapshots WHERE '+rivalKey+' AND data_day<=? ORDER BY observed_at DESC,id DESC LIMIT 60',...args,date),
  sql(db,'SELECT * FROM review_scans WHERE '+rivalKey+' AND observed_at>=? AND observed_at<? ORDER BY observed_at DESC,id DESC LIMIT 1',...args,localMidnight(shiftDay(date,-29)),localMidnight(shiftDay(date,1))).first(),
  sql(db,'SELECT enabled FROM rival_monitors WHERE '+rivalKey,...args).first(),
  list(db,'SELECT app_id AS id,title FROM rival_monitors WHERE store=? AND country=? AND enabled=1 ORDER BY title',scope.store,scope.country)
 ]);
 const all=chart?await entries(db,chart.id):[];
 const app=all.find(a=>a.id===id)||{id,name:known.title,image:known.image||'',publisher:known.publisher||'',rank:null};
 const keyFor=x=>matchTopic(x.name,scope.category)?.key;
 const category=keyFor(app);
 const peers=all.filter(x=>x.id!==id).map(x=>({id:x.id,name:x.name,rank:x.rank,related:Boolean(category&&keyFor(x)===category)}))
 .sort((a,b)=>Number(b.related)-Number(a.related)||Math.abs(a.rank-(app.rank||1))-Math.abs(b.rank-(app.rank||1))||a.rank-b.rank);
 const peer=body.peerId?peers.find(a=>a.id===body.peerId):peers.find(a=>a.related)||null;
 if(body.peerId&&!peer)throw problem(422,'Đối thủ so sánh phải thuộc cùng bảng và khác ứng dụng đang chọn.');
 const [keywords,peerSnap,ranks]=await Promise.all([
  rivalKeywords(db,scope,date,id,peer?.id),
  peer?sql(db,'SELECT profile,observed_at FROM rival_snapshots WHERE '+rivalKey+' AND data_day<=? ORDER BY observed_at DESC,id DESC LIMIT 1',...rivalArgs(scope,peer.id),date).first():null,
  list(db,`WITH c AS (SELECT *,row_number() OVER(PARTITION BY collection,category ORDER BY COALESCE(source_updated,observed_at) DESC,observed_at DESC,id DESC) AS n FROM trending_charts WHERE store=? AND country=? AND data_day=?)
   SELECT c.id,c.collection,c.category,e.rank FROM c JOIN trending_chart_entries e ON c.id=e.chart_id WHERE n=1 AND e.app_id=? ORDER BY c.category,c.collection`,scope.store,scope.country,date,id)
 ]);
 for(const r of records)r.profile=JSON.parse(r.profile);
 const latest=records[0],profile=latest?.profile||null,feedback=review?feedbackSummary(review):null;
 const timeline=rivalTimeline(records);
 const peerProfile=peerSnap?JSON.parse(peerSnap.profile):null;
 const shots=profile?.assets||[];
 const orientations={portrait:0,landscape:0,square:0,unknown:0};
 for(const a of shots)orientations[!a.width||!a.height?'unknown':a.height>a.width?'portrait':a.height<a.width?'landscape':'square']++;
 const idea=rivalStrategy(app,profile,feedback,keywords,peer,scope.category,scope.country);
 const visualAdvice=[];
 if(shots.length){
   const first=shots[0];
   if(first.width&&first.height){
    const aspect=first.height/first.width;
    visualAdvice.push(aspect>1.8?'Ảnh đầu có khung dọc dài. Hãy kiểm tra ở kích thước thu nhỏ xem lợi ích và thao tác chính có cùng xuất hiện mà không cần phóng to.':aspect<1?'Ảnh mở đầu có khung ngang. Hãy thử một bố cục tập trung vào tác vụ chính rồi so thời gian nhận ra công dụng.':'Ảnh mở đầu gần vuông hoặc dọc ngắn. Đối chiếu bản chỉ có một điểm nhấn với bản có thêm chú thích.');
   }
   const patterns=Object.values({...orientations,unknown:0}).filter(n=>n>0).length;
   visualAdvice.push(patterns>1?'Bộ ảnh đổi hướng khung hình. Kiểm tra độ liền mạch khi người dùng lướt trên cùng một điện thoại.':'Kiểm tra ba ảnh đầu theo thứ tự lợi ích, thao tác, kết quả. Hỏi người mới nhớ được bước nào sau 5 giây.');
   if(idea.topic)visualAdvice.push('Bản thử khác biệt cho '+idea.name+' có thể mở bằng kết quả này. '+nicheByKey(idea.topic).outcome);
 }
 return {scope,date,app,profile,tracked,monitoring:!!monitor?.enabled,chartId:chart?.id||null,ranks,
  evidence:latest?{id:latest.id,at:latest.observed_at,origin:latest.origin,day:latest.data_day}:null,observations:records.length,
  ...timeline,visualAdvice,signals:businessSignals(profile),orientations,keywords,feedback,idea,peers,
  peer:peer?{...peer,at:peerSnap?.observed_at||null,price:peerProfile?.price,version:peerProfile?.releases[0]?.version,
     images:peerProfile?.assets.length,signals:businessSignals(peerProfile)}:null};
}


async function rivalMarkdown(db,scope,day,body){
 const r=await rivalReport(db,scope,day,body),d=r.profile,f=r.feedback,p=r.idea,m=mdText;
 const date=x=>x?observedDay(x):'Chưa rõ';
 const content=[
  '# Hồ sơ đối thủ · '+m(r.app.name),'','**TAKI App Intelligence 1.7** · '+storeNames[scope.store]+' · '+m(regions[scope.country][0])+' · '+r.date,'',
  '[Xem trang gốc]('+storePage(scope,r.app.id)+') · '+m(r.app.id)+' · '+m(d?.publisher||r.app.publisher||'Chưa rõ nhà phát hành'),
  '',r.evidence?'Hồ sơ gần nhất lấy ngày '+r.evidence.day+' từ '+m(d.source)+(r.evidence.origin==='file'?' qua tệp nhập.':'.'):'Chưa có bản chụp hồ sơ cửa hàng.',
  '', '## Vị trí trong các bảng','',...(r.ranks.length?r.ranks.map(x=>'- '+categoryMap[x.category][0]+' · '+collections[x.collection][0]+' · Hạng '+x.rank+' · '+m(x.id)):['Chưa có hạng cùng ngày.']),
  '', '## Cách kiếm tiền','',...(r.signals.length?r.signals.map(x=>'- '+m(x.name)+' · '+m(x.value)+' ('+m(x.source)+')'):['Chưa có thông tin trực tiếp.']),
  '', 'Giá công bố và dấu hiệu về gói mua không cho biết doanh thu. Thiếu nhãn không có nghĩa là ứng dụng không sử dụng hình thức đó.',
  '', '## Phiên bản và thay đổi','',
  r.history.length?r.history.length+' phiên bản có mã khác nhau từ '+r.observations+' lần lưu gần nhất.'+(r.median!=null?' Trung vị khoảng cách giữa các mốc có ngày là '+r.median+' ngày.':''):'Chưa có mốc phát hành.',
  '', '| Phiên bản | Ngày cập nhật | Nguồn |','|---|---|---|',
  ...r.history.map(x=>'| '+m(x.version)+' | '+date(x.updated)+' | '+m(x.source)+' |'),
  '', ...r.updates.slice(0,12).flatMap(x=>x.changes.map(c=>'- '+date(x.at)+' · '+m(c.label)+' từ '+m(c.from)+' sang '+m(c.to))),
  r.updates.length?'':'Chưa ghi nhận thay đổi giữa các lần lưu của TAKI.',
  '', '## Ảnh giới thiệu','',d?.assets.length?d.assets.length+' ảnh · '+r.orientations.portrait+' dọc, '+r.orientations.landscape+' ngang, '+r.orientations.square+' vuông, '+r.orientations.unknown+' chưa rõ tỷ lệ.':'Chưa có bộ ảnh.',
  '',...(d?.assets||[]).map((a,n)=>'- [Ảnh '+(n+1)+']('+a.url.replaceAll('(','%28').replaceAll(')','%29')+')'+(a.width&&a.height?' · '+a.width+' × '+a.height:'')),
  '',...r.visualAdvice.map(x=>'- '+m(x)),
  '', '## Từ khóa ASO trong 30 ngày','',
  r.peer?'Đối chiếu với '+m(r.peer.name)+' ở hạng '+r.peer.rank+'. '+(r.peer.related?'Tên hai app cùng khớp một nhóm, cần xác nhận nhu cầu thực tế.':'Đây là ứng dụng do người dùng chọn.'):'Chưa chọn đối thủ cùng bảng.',
  ...(r.peer?.at?['','| Chỉ số | App chính | Đối chiếu |','|---|---|---|',
    '| Ngày lưu | '+date(r.evidence?.at)+' | '+date(r.peer.at)+' |',
    '| Phiên bản | '+m(d?.releases[0]?.version||'—')+' | '+m(r.peer.version||'—')+' |',
    '| Giá tải | '+m(d?.price||'—')+' | '+m(r.peer.price||'—')+' |',
    '| Số ảnh | '+(d?.assets.length??'—')+' | '+(r.peer.images??'—')+' |',
    '| Dấu hiệu khác | '+m(r.signals.filter(x=>x.name!=='Giá tải').map(x=>x.name).join(', ')||'—')+' | '+m(r.peer.signals.filter(x=>x.name!=='Giá tải').map(x=>x.name).join(', ')||'—')+' |',
    '', '[Mở ứng dụng đối chiếu]('+storePage(scope,r.peer.id)+')'
   ]:[]),
  '', '| Từ khóa | App | Đối chiếu | Độ sâu | Ngày quét | Mã lượt quét |','|---|---:|---:|---:|---|---|',
  ...r.keywords.map(k=>'| '+m(k.term)+' | '+(k.rank||'—')+' | '+(k.peerRank||'—')+' | '+k.depth+' | '+date(k.at)+' | '+m(k.id)+' |'),
  '', r.keywords.length?'Dấu “—” biểu thị không có vị trí trong mẫu hoặc chưa chọn ứng dụng. Vị trí có thể gồm kết quả quảng cáo.':'Chưa lưu lượt quét từ khóa.',
  '', m(p.aso),'', '## Tiếng nói người dùng','',
  f?f.low+'/'+f.total+' nhận xét có 1–2 sao. Có '+f.unknown+' nhận xét thấp sao chưa phân loại. Lượt lấy '+m(f.scan)+' ngày '+date(f.at)+'.':'Chưa có mẫu đánh giá trong 30 ngày.',
  '',m(p.why),'','## Giả thuyết để tạo khác biệt','',
  '**'+m(p.name)+'** · '+m(p.audience)+'.','',m(p.idea),'',m(p.hypothesis),'',m(p.experiment),'',m(p.pass)+' '+m(p.stop),
  '',m(p.pricing),'','Từ khóa cần thử thêm · '+m(p.term)+'. Dùng hình ảnh và nội dung do đội tự tạo. Kiểm chứng bằng hành vi thực trước khi mở rộng.',
  '',r.evidence?'Mã bản lưu '+m(r.evidence.id)+'.':'',''
 ];
 return {filename:'TAKI_Doi_thu_'+scope.store+'_'+r.app.id+'_'+r.date+'.md',markdown:content.join('\n')};
}

