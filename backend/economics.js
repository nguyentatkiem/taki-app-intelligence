// All money is VND. Never back-calculate installs or turnover from a chart position.
function biNumber(input,k,label,max,min=0,integer=true){
 const n=input[k];
 if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isSafeInteger(n)))throw problem(422,'Kiểm tra '+label+' ('+min+' – '+max+').');
 return n;
}
// NIST/SEMATECH e-Handbook, 7.2.4.1. Wilson score, two-sided 95% for a binomial proportion.
function biWilson(success,total){
 const z=1.959963984540054,p=success/total,q=z*z/total;
 const center=(p+q/2)/(1+q),radius=z*Math.sqrt(p*(1-p)/total+q/(4*total))/(1+q);
 return [success===0?0:Math.max(0,center-radius),p,success===total?1:Math.min(1,center+radius)];
}
function biPercentRange(data,a,b,label){
 const lo=biNumber(data,a,label,100,0,false),hi=biNumber(data,b,label,100,lo,false);
 return [lo,(lo+hi)/2,hi].map(v=>v/100);
}
function biSample(input){
 if(input.aligned!==true)throw problem(422,'Xác nhận các mẫu cùng thị trường, kho, ngách và kỳ đo.');
 const source=buildString(required(input.source,180,'nguồn lượng cài'));
 const panel=buildString(required(input.panel,180,'nguồn tỷ trọng'));
 if(source.toLowerCase()===panel.toLowerCase())throw problem(422,'Cần hai nguồn độc lập cho lượng cài và tỷ trọng.');
 const observed=biNumber(input,'observed','lượt cài ứng dụng đối chứng',1e10,1);
 const size=biNumber(input,'size','cỡ mẫu',1e8,1),hits=biNumber(input,'hits','lần cài app đối chứng trong mẫu',size,1);
 const interval=biWilson(hits,size);
 const totals=interval.slice().reverse().map(x=>Math.round(observed/x));
 if(totals[2]>1e12)throw problem(422,'Mẫu quá thưa để định cỡ thị trường. Hãy bổ sung đối chứng.');
 return {totals,interval,data:{source,panel,observed,size,hits,aligned:true}};
}
async function biModel(db,scope,day,key,params){
 if(!params||typeof params!=='object'||Array.isArray(params))throw problem(422,'Thiếu giả định.');
 const i=params,model=i.model,title=buildString(required(i.title,100,'tên kịch bản'));
 let totals=null,interval=null,calibration=null,installs,quality,volume=null;
 const config={model,title};
 if(model==='plan'){
  const a=biNumber(i,'low','lượt cài thấp',1e9),b=biNumber(i,'high','lượt cài cao',1e9,a);
  installs=[a,Math.round((a+b)/2),b];Object.assign(config,{low:a,high:b});
  quality='Giả định tự nhập. Không có khoảng tin cậy thống kê cho lượt cài.';
 }else if(model==='saved'){
  const id=required(i.volumeId,64,'mã ước lượng');
  volume=await sql(db,`SELECT * FROM niche_volume WHERE id=? AND country=? AND store=? AND data_day=? AND topic=?`,id,scope.country,scope.store,day,key).first();
  if(!volume)throw problem(422,'Ước lượng nguồn không khớp kho, ngách, quốc gia hoặc ngày.');
  const range=projectVolume(volume.observed,volume.share_low,volume.share_high);
  totals=[range.lower,Math.round((range.lower+range.upper)/2),range.upper];
  config.volumeId=id;
  quality='Khoảng suy ra từ hai nguồn đã lưu. Đây là biên giả định của tỷ trọng, chưa có sai số lấy mẫu.';
 }else if(model==='sample'){
  const result=biSample(i);
  ({totals,interval}=result);Object.assign(config,result.data);
  quality='Khoảng Wilson 95% cho tỷ trọng app đối chứng, quy đổi ngược ra quy mô ngách với lượng đối chứng cố định. Chỉ phù hợp mẫu đại diện, độc lập. Khoảng này chưa tính thiên lệch chọn mẫu.';
 }else throw problem(422,'Chọn cách ước lượng lượt cài.');
 if(totals){
  const reach=biPercentRange(i,'captureLow','captureHigh','thị phần mục tiêu');
  Object.assign(config,{captureLow:i.captureLow,captureHigh:i.captureHigh});
  installs=totals.map((v,k)=>Math.round(v*reach[k]));
 }
 let conversion;
 if(i.measured===true){
  const trial=biNumber(i,'trial','lượng cài trong phép thử',1e8,1);
  const paid=biNumber(i,'paid','lượt trả tiền trong phép thử',trial);
  const evidence=buildString(required(i.evidence,180,'nguồn phép thử giá'));
  if(i.samePrice!==true)throw problem(422,'Cần xác nhận điều kiện thử giá tương đương.');
  conversion=biWilson(paid,trial);
  calibration={trial,paid,evidence,samePrice:true};Object.assign(config,calibration,{measured:true});
 }else{
  conversion=biPercentRange(i,'rateLow','rateHigh','tỷ lệ trả tiền');Object.assign(config,{measured:false,rateLow:i.rateLow,rateHigh:i.rateHigh});
 }
 for(const [k,label,max,min] of [
  ['days','tổng ngày công',1e5,0],['rate','chi phí mỗi ngày công',1e8,0],['setup','chi phí một lần',1e12,0],
  ['price','giá một lượt mua',1e9,1],['operating','vận hành',1e12,0],['marketing','tiếp thị',1e12,0],
  ['fee','tỷ lệ khấu trừ',100,0]])config[k]=biNumber(i,k,label,max,min,k!=='fee');
 const cost=config.days*config.rate+config.setup;
 const fixed=config.operating+config.marketing;
 const unit=config.price*((100-config.fee)/100);
 const breakeven=unit>0?Math.ceil(fixed/unit):fixed===0?0:null;
 const hurdle=unit>0?Math.ceil((fixed+cost/12)/unit):cost+fixed===0?0:null;
 if([breakeven,hurdle].some(n=>n!==null&&!Number.isSafeInteger(n)))throw problem(422,'Đơn giá sau khấu trừ quá nhỏ để tính ngưỡng.');
 const scenarios=installs.map((downloads,k)=>{
  const buyers=Math.round(downloads*conversion[k]),gross=buyers*config.price;
  if(!Number.isSafeInteger(gross)||gross>5e14)throw problem(422,'Kịch bản vượt giới hạn tính toán. Hãy kiểm tra đơn vị.');
  const revenue=Math.round(gross*((100-config.fee)/100)),cash=revenue-fixed;
  const payback=cash>0?Math.ceil(cost/cash):cost===0&&cash===0?0:null;
  return {name:['Thận trọng','Cơ sở','Thuận lợi'][k],downloads,conversion:conversion[k],buyers,gross,revenue,cash,payback,
   year:cash*12-cost,balance:Array.from({length:13},(_,m)=>m*cash-cost)};
 });
 const [lo,base,hi]=scenarios;
 const next=hi.cash<=0?'Ngay cả biên thuận lợi cũng không tạo dòng tiền dương. Kiểm tra chi phí và mức giá trước khi mở rộng.':
  base.cash<=0?'Kịch bản cơ sở chưa tạo dòng tiền dương. Kiểm chứng tỷ lệ trả phí bằng thử nghiệm nhỏ.':
  lo.cash<=0?'Ở biên thấp dự án chưa tạo dòng tiền dương. Kiểm chứng chi phí thu hút khách và tỷ lệ trả tiền trước.':
  base.year<0?'Kịch bản cơ sở cần hơn 12 tháng. Thử thu hẹp phạm vi bản đầu và đo lại chi phí.':
  'Kịch bản cơ sở bù được chi phí trong năm đầu. Đo thực tế bằng một nhóm thử nghiệm trước khi tăng ngân sách.';
 return {config,from:shiftDay(day,-29),until:day,quality,totals,interval,conversion,volume,calibration,
  cost,fixed,breakeven,hurdle,scenarios,next,warning:'Các biên doanh thu là kịch bản kết hợp, không phải khoảng tin cậy 95%. Mỗi lượt cài mới có tối đa một lần mua trong 30 ngày. Giữ dòng tiền cố định sau phát hành, chưa tính gia hạn, thuế và chiết khấu thời gian.'};
}
async function biCompute(db,scope,day,body){
 const date=nicheDay(day),t=nicheByKey(body.key);
 const model=await biModel(db,scope,date,t.key,body.input);
 const board=await businessBoard(db,scope,date);
 const idea=board.topics.find(x=>x.key===t.key);
 const refs=board.ranked.filter(r=>r.key===t.key&&r.store===scope.store);
 if(!idea||!refs.length)throw problem(422,'Chọn kho và ngách có dữ liệu trong ngày này.');
 const snapshot={version:biVersion,country:scope.country,store:scope.store,day:date,key:t.key,idea,refs,model};
 const payload=JSON.stringify(snapshot),id=await hash(payload);
 if(body.save===true){
  if(id!==body.previewId)throw problem(409,'Dữ liệu hoặc giả định đã đổi. Hãy tính lại trước khi lưu.');
  await sql(db,'INSERT OR IGNORE INTO business_cases(id,country,store,topic,data_day,created_at,title,payload) VALUES(?,?,?,?,?,?,?,?)',
   id,scope.country,scope.store,t.key,date,now(),model.config.title,payload).run();
  return biCases(db,scope,{caseId:id});
 }
 return {id,...snapshot,created:null};
}
async function biCases(db,scope,body){
 if(body.caseId){
  const row=await sql(db,'SELECT id,created_at,payload FROM business_cases WHERE country=? AND id=?',scope.country,required(body.caseId,64,'mã kịch bản')).first();
  if(!row)throw problem(404,'Không tìm thấy kịch bản trong thị trường này.');
  return {id:row.id,created:row.created_at,...JSON.parse(row.payload)};
 }
 return {items:await list(db,`SELECT id,topic,title,store,country,data_day,created_at,
   json_extract(payload,'$.model.cost') AS cost,json_extract(payload,'$.model.scenarios[1].cash') AS cash,
   json_extract(payload,'$.model.scenarios[1].payback') AS payback
   FROM business_cases WHERE country=? ORDER BY created_at DESC,id DESC LIMIT 100`,scope.country)};
}

