function moneyFiles(b,rate){
 if(!Number.isSafeInteger(rate)||rate<1||rate>100000000)throw problem(422,'Đơn giá cần từ 1 đồng đến 100 triệu đồng/ngày.');
 const byRef=new Map(b.records.map(a=>[a.ref,a]));
 const rows=b.top.map((ref,i)=>{
  const a=byRef.get(ref),t=b.catalog[a.key],e=b.efforts[t.effort];
  return [i+1,a.store,a.id,a.title,a.score,a.paid,a.gross,a.days,a.word,t.name,e.label,...e.days,e.days[0]*rate,e.days[1]*rate];
 });
 const summary=['# AI Money Radar · '+b.country+' · '+b.day,'',
  b.counts.positions+' vị trí · '+b.counts.apps+' hồ sơ theo kho · '+b.top.length+' hồ sơ trong danh sách rút gọn.',
  'Dữ liệu tháng từ '+b.from+' đến '+b.day+' có '+b.monthDays.length+' ngày quan sát. Công lao động tính theo '+rate.toLocaleString('vi-VN')+' đồng/ngày.','',
  '## Danh mục thử nghiệm theo quy tắc','',...b.portfolio.map((key,i)=>{
   const t=b.themes.find(x=>x.key===key),a=t.refs[0];
   return [`### ${i+1}. ${t.name}`,'',t.audience+'. '+t.promise,t.price,
    'Bằng chứng · '+bmd(a.title)+' · '+a.store+' · '+a.bestDay+' · '+a.collection+' / '+a.category+' #'+a.best,
    'Nguồn · '+bmd(a.chart),''].join('\n');
  }),...b.rules.map(r=>'- '+r)].join('\n');
 const signals=b.records.flatMap(a=>a.signals.map(x=>[a.store,a.id,a.title,x.category,x.collection,x.rank,x.chart,a.profile?.price,a.profile?.iap,a.profile?.ads,a.profile?.subscription?'Có nhắc':null,a.profile?.day,a.profile?.snapshot]));
 return [
  {name:'01_doc_nhanh.md',content:summary},
  {name:'02_top100.csv',content:builderCsv([['STT','Kho','Mã','App','Điểm','Hạng trả phí tốt nhất','Hạng doanh thu tốt nhất','Ngày xuất hiện trong tháng','Từ khớp','MVP','Độ khó','Ngày công thấp','Ngày công cao','Chi phí thấp VND','Chi phí cao VND'],...rows])},
  {name:'03_bang_goc.csv',content:builderCsv([['Kho','Mã','App','Danh mục','Loại bảng','Hạng','Mã bảng','Giá niêm yết','Mua trong app','Quảng cáo','Thuê bao','Ngày hồ sơ','Mã hồ sơ'],...signals])},
  {name:'04_danh_muc_thang.csv',content:builderCsv([['MVP','Đối tượng','Phạm vi','Giả thuyết giá','Điểm','Số mã theo kho','Số ngày của mã xuất hiện nhiều nhất','Nguồn mạnh nhất','Ngày nguồn','Mã bảng'],...b.themes.map(t=>[t.name,t.audience,t.promise,t.price,t.score,t.count,t.days,t.refs[0].title,t.refs[0].bestDay,t.refs[0].chart])])},
  {name:'05_du_lieu.json',content:JSON.stringify({...b,rate},null,2)}
 ];
}
