const biGuide=[
 'Mỗi dòng là một hồ sơ theo kho và bảng, được nhận diện bằng cụm từ trong tên ứng dụng. Một thương hiệu có thể xuất hiện trên hai kho. Top 100 ưu tiên hồ sơ cần nghiên cứu, không đo quy mô hay doanh thu.',
 'Điểm gồm vị trí tối đa 30, mật độ 20, hiện diện hai kho 15, đà tăng 15, số thị trường khác 10 và nhận xét 10. Thiếu dữ liệu không cộng điểm. Độ phủ là tổng trọng số có dữ liệu.',
 'Mật độ trong một kho = min(100, 8 × số hồ sơ cùng ngách trong Top 100 + 10 × số trong Top 20). Dưới 30 là ít, từ 60 là nhiều. Bảng không đủ 100 vị trí sẽ để trống. Đây chỉ là mức cạnh tranh quan sát trong mẫu.',
 'Tăng mạnh khi vào nhóm 50 và tăng ít nhất 10 bậc so với hôm qua hoặc 25 bậc so với 7 ngày trước. Vào Top 50 cần hai bảng liên tiếp đủ 50 vị trí. Ra mắt gần đây cần ngày phát hành trong 90 ngày. Thứ hạng chỉ so với cùng kho, nguồn, nước và bảng.',
 'Nhận xét được phân loại tự động bằng Naive Bayes. Chỉ dùng chủ đề có ít nhất 3 phản hồi 1–2 sao trong mẫu tối thiểu 10. Cần đọc lại mẫu. Hướng sản phẩm do quy tắc và mẫu theo ngách đề xuất.'
];
function biExports(r){
 const topics=new Map(r.topics.map(t=>[t.key,t]));
 const picks=r.topics.slice(0,5),top=r.ranked.slice(0,100),strong=r.moves.filter(x=>x.burst);
 const head=['# TAKI App Intelligence · Ưu tiên nghiên cứu', '', regions[r.country][0]+' · '+r.day+' · '+r.version,'',
  r.positions+' vị trí trong '+r.charts.length+' bảng miễn phí. Nhận diện '+r.ranked.length+' hồ sơ thuộc '+r.topics.length+' ngách. Có '+new Set(top.map(a=>a.key)).size+' ngách trong '+top.length+' hồ sơ dẫn đầu.','',
  r.withHistory?strong.length+' hồ sơ tăng mạnh. Có mốc so sánh cho '+r.withHistory+'/'+r.charts.length+' bảng.':'Chưa có mốc so sánh phù hợp để kết luận tăng hạng.',
  r.moves.filter(a=>a.recent).length+' vị trí thuộc ứng dụng ra mắt gần đây trong '+r.releaseCount+' vị trí có ngày phát hành.','',
  '## Năm hướng thử nghiệm đầu tiên',''];
 for(const [i,t] of picks.entries()){
  head.push('### '+(i+1)+'. '+bmd(t.name)+' · '+t.score+'/100','',bmd(t.promise),'',
   '**Căn cứ** · '+bmd(t.proof.join(' ')),'','**Đối tượng** · '+bmd(t.audience),'',
   '**Việc đầu tiên** · '+bmd(t.action)+'. '+bmd(t.move),'',...t.features.map((s,j)=>(j+1)+'. '+bmd(s)),'',
   '**Nghiệm thu đề xuất** · Ít nhất 7/10 người mới có thể '+bmd(t.goal)+'.','',bmd(t.risks),'');
 }
 head.push('## Nguồn','',bTable(['Kho','Bảng','Độ sâu sử dụng','Nguồn','Mã bảng'],r.charts.map(c=>[storeNames[c.store],categoryMap[c.category][0],c.used,c.source,c.id])),
  '','## Cách đọc','',...biGuide.map(s=>'- '+s),'','Mở mục Hiệu quả kinh doanh để nhập dữ liệu cài đặt và chi phí. Xếp hạng riêng lẻ chưa đủ để tính doanh thu.','');
 const main=[['STT','Ngách','Dự án gợi ý','Ứng dụng','Kho','Bảng','Hạng','Điểm','Độ phủ','Mật độ','Cạnh tranh','Đổi 1 ngày','Đổi 7 ngày','Phạm vi quốc gia','Cụm khớp','Mã app','Mã bảng','Ngày','Nước'],
  ...top.map(x=>[x.position,topics.get(x.key).label,topics.get(x.key).name,x.name,storeNames[x.store],categoryMap[x.category][0],x.rank,x.score,x.coverage,x.competition.index,x.competition.level,x.d1,x.d7,x.countries.join(' '),x.match,x.id,x.chart_id,r.day,r.country])];
 const signals=[['Tên','Kho','Loại bảng','Tín hiệu','Hạng','Hôm qua','7 ngày trước','Phát hành','Mã hồ sơ','Bảng','Bảng 1 ngày','Bảng 7 ngày','Ngày','Nước'],
  ...r.moves.map(x=>[x.name,storeNames[x.store],categoryMap[x.category][0],x.flags.join(' / '),x.rank,x.prev,x.before,x.released,x.id,x.chart_id,x.priorId,x.weekId,r.day,r.country])];
 const density=[['Ngách','Kho','Cạnh tranh','Mật độ','Hiện diện','Trong Top 20','Độ sâu bảng','Ứng dụng đề xuất','Ưu tiên','Thử nghiệm'],
  ...r.topics.flatMap(t=>t.shops.map(s=>[t.label,storeNames[s.store],s.level,s.index,s.entries,s.top,s.depth,t.name,t.action,t.test]))];
 return [{name:'00_de_xuat.md',content:head.join('\n')},{name:'01_top_100.csv',content:builderCsv(main)},
   {name:'02_tin_hieu.csv',content:builderCsv(signals)},{name:'03_canh_tranh.csv',content:builderCsv(density)},
   {name:'04_bang_chung.json',content:JSON.stringify({version:r.version,day:r.day,country:r.country,charts:r.charts,top,topics:r.topics,signals:r.moves},null,2)}];
}
async function biReport(db,scope,day){
 const r=await businessBoard(db,scope,day);
 if(!r.positions)throw problem(404,'Chưa có dữ liệu trong ngày này.');
 return {day:r.day,country:r.country,files:biExports(r)};
}

