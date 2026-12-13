async function validationRefresh(db,scope,day,body){
 const date=nicheDay(day),today=observedDay(now()),kind=body.kind;
 if(date!==today)throw problem(409,'Chỉ có thể cập nhật nguồn cho ngày hiện tại.');
 if(kind!=='profile'&&kind!=='reviews')throw problem(422,'Loại nguồn cần là giá hoặc nhận xét.');
 const id=validId(scope.store,body.appId),chart=required(body.chartId,120,'bảng nguồn');
 const found=await sql(db,`SELECT e.title FROM trending_chart_entries e JOIN trending_charts c ON e.chart_id=c.id
 WHERE c.id=? AND e.app_id=? AND c.country=? AND c.store=? AND c.data_day=? AND e.rank<=100 AND ${moneyFilter}`,chart,id,scope.country,scope.store,date).first();
 if(!found)throw problem(422,'Bảng thương mại không khớp ứng dụng, thị trường hoặc ngày.');
 const args=[scope.country,scope.store,id,kind,date],lease=crypto.randomUUID(),stamp=now();
 const key='country=? AND store=? AND app_id=? AND kind=? AND day=?';
 const claim=await sql(db,`INSERT INTO validation_refresh(country,store,app_id,kind,day,status,updated_at,lease) VALUES(?,?,?,?,?,'running',?,?)
 ON CONFLICT(country,store,app_id,kind,day) DO UPDATE SET status='running',updated_at=excluded.updated_at,lease=excluded.lease,detail=NULL
 WHERE validation_refresh.status='running' AND validation_refresh.updated_at<? RETURNING lease`,...args,stamp,lease,new Date(Date.parse(stamp)-180000).toISOString()).first();
 const read=()=>sql(db,'SELECT status,source_id sourceId,detail,updated_at checked FROM validation_refresh WHERE '+key,...args).first();
 if(!claim)return read();
 let sourceId=null,status='done',message=null;
 try{
  if(kind==='reviews'){
   const scan=await appReviews(db,scope,id,true);
   if(!scan||observedDay(scan.observed_at)!==date)throw problem(503,'Mẫu hiện có thuộc ngày trước. Thử lại vào lượt sau.');
   sourceId=scan.id;
  }else{
   const current=await sql(db,'SELECT id FROM rival_snapshots WHERE country=? AND store=? AND app_id=? AND data_day=? ORDER BY observed_at DESC,id DESC LIMIT 1',scope.country,scope.store,id,date).first();
   sourceId=current?.id||(await captureListing(db,scope,{appId:id},date)).id;
  }
 }catch(e){status='failed';message=e.status?e.message:'Không lấy được nguồn cửa hàng trong lượt này.';}
 await sql(db,'UPDATE validation_refresh SET status=?,source_id=?,detail=?,updated_at=? WHERE '+key+' AND lease=?',status,sourceId,message,now(),...args,lease).run();
 return read();
}
function validationBrief(board,c){
 const stats='Thị trường '+board.country+' · ngày '+board.day+' · tín hiệu thị trường '+c.marketScore+'/100 · bằng chứng cho ý tưởng '+c.evidenceScore+'/100.';
 const lines=['# '+bmd(c.name),'',stats,'',c.audience+'. '+c.promise,'',
 '## Nhu cầu và bằng chứng','',c.sample+' nhận xét có ngày hợp lệ, gồm '+c.low+' nhận xét 1–2 sao. '+c.aligned+' phản ánh liên quan đến tác vụ theo gợi ý hoặc kết quả duyệt, từ '+c.publishers+' tên nhà phát hành phân biệt.',''];
 lines.push('Đội R&D đã duyệt '+c.auditMetrics.reviewed+'/'+c.low+' phản ánh điểm thấp và xác nhận '+c.auditMetrics.confirmed+' phản ánh liên quan.','');
 for(const i of c.issues.slice(0,3)){
  const q=i.quotes.find(q=>q.aligned)||i.quotes[0];
  lines.push('- '+bmd(i.label)+' · '+i.count+' nhận xét / '+i.apps+' mã app / '+i.publishers+' nhà phát hành.',
   '  > '+bmd(q.text.slice(0,240)),'  '+bmd(q.title)+' · '+q.stars+' sao · '+bmd(q.at)+' · mã '+bmd(q.reviewId)+' · '+q.url);
  if(q.audit)lines.push('  Duyệt '+bmd(q.audit.at.slice(0,10))+' · '+(q.audit.relevant?'liên quan':'không liên quan')+' · '+bmd(q.audit.reason));
 }
 lines.push('','## Đối thủ và mốc giá','');
 for(const a of c.apps.slice(0,3))lines.push('- '+bmd(a.title)+' · '+a.store+' · '+a.collection+' / '+a.category+' #'+a.best+' · '+(bmd(a.trend.current?.price)||'Chưa rõ giá')+' · '+(a.trend.current?.day||'Chưa có ngày quan sát')+' · '+a.url);
 if(validationTrialText(c))lines.push('','## Kết quả thử MVP','',validationTrialText(c));
 lines.push('','## Phần còn thiếu','',...c.gaps.map(g=>'- '+g),'','## Phép thử tuần này','',c.action,c.price,'',
 'Các mẫu chưa duyệt dùng chủ đề và từ khớp do hệ thống gợi ý. Mẫu đã duyệt dùng quyết định mới nhất cho đúng nội dung và ý tưởng.');
 return lines.join('\n');
}
