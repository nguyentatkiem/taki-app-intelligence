function scanGap(a){
 if(!a.full)return a.vnRank?'#'+a.vnRank+' · bảng chưa đủ':'Thiếu bảng Việt Nam';
 if(a.vnRank)return '#'+a.vnRank;
 return 'Ngoài Top 100';
}
function scanFact(a){
 return storeNames[a.store]+' · #'+a.best+' tại '+regions[a.lead][0]+' · Top 20 tại '+a.top20+' nước ngoài Việt Nam · Việt Nam '+scanGap(a)+'.';
}
function scanPair(r,a){return r.topics.find(g=>g.key===a.key&&g.store===a.store);}
function scanAction(a){
 if(!a.full)return 'Bổ sung bảng Việt Nam cùng kho trước khi kết luận chênh lệch.';
 if(a.rare&&['outside','lower'].includes(a.gap))return 'Thử bản mẫu tiếng Việt và đo khả năng hoàn thành tác vụ đầu tiên.';
 if(['outside','lower'].includes(a.gap))return 'Kiểm tra ứng dụng có phục vụ Việt Nam và phỏng vấn khách đang dùng giải pháp khác.';
 if(a.burst)return 'Theo dõi thêm ba ngày để tách biến động ngắn hạn.';
 return 'So sánh với đối thủ tại Việt Nam và kiểm tra một tác vụ cụ thể.';
}
function scanEscape(s){
 return String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function scannerFiles(r){
 const c=r.counts,get=ref=>r.records.find(x=>x.ref===ref),m=bmd,h=scanEscape;
 const top=r.top.map(get),picks=r.picks.map(get),gaps=r.records.filter(x=>['lower','outside'].includes(x.gap)),fast=r.records.filter(x=>x.burst);
 const index=[['STT','Hồ sơ','Mã','Kho','Ngách','Điểm','Độ phủ','Nước dẫn đầu','Hạng','Số nước Top 20','Số nước Top 50','Việt Nam','Cụm từ khớp','Nước nhận diện','Ngày']];
 function row(a,i){return [i+1,a.name,a.id,storeNames[a.store],scanPair(r,a)?.label||'Chưa phân loại',a.score,a.known,a.lead,a.best,a.top20,a.top50,scanGap(a),a.match,a.matchCountry,r.day];}
 const matrix=[['Hồ sơ','Mã','Kho','Quốc gia','Hạng','Đổi 1 ngày','Đổi 7 ngày','Vào Top 50','Ngày','Mã bảng']];
 for(const a of top)for(const [k,rank,d1,d7,entry] of a.ranks)matrix.push([a.name,a.id,a.store,k,rank,d1,d7,entry?'Có':'',r.day,r.markets.find(x=>x.country===k&&x.store===a.store).id]);
 const coverage=[['Nước','Thị trường','Kho','Ngày','Trạng thái','Vị trí dùng','Độ sâu','Ứng dụng #1','Nguồn','Thời điểm thu','Mã bảng','Mốc 1 ngày','Mốc 7 ngày'],
  ...r.markets.map(s=>[s.country,regions[s.country][0],storeNames[s.store],r.day,s.status,s.used,s.depth,s.leader,s.source,s.observed_at,s.id,s.d1,s.d7])];
 const themes=[['Ngách','Kho','Mã Top 20 quốc tế','Nước có mặt','Số tên khớp VN','Tín hiệu thưa','Đề xuất','Khách hàng','Phép thử'],
  ...r.topics.map(t=>[t.label,storeNames[t.store],t.leaders,t.countries.join(' '),t.local,t.local==null?'Thiếu bảng':t.rare?'Có':'Chưa đạt',t.idea,t.users,t.goal])];
 const changes=[['Hồ sơ','Kho','Mã','Nước','Hạng','Đổi 1 ngày','Đổi 7 ngày','Ngày phát hành quan sát','Nước có ngày phát hành','Mới và tăng nhanh']];
 for(const x of fast)for(const [country,rank,d1,d7] of x.ranks)if(rank<=50&&(d1>=10||d7>=25))changes.push([x.name,storeNames[x.store],x.id,country,rank,d1,d7,x.release?.slice(0,10),x.releaseMarket,x.recent?'Có':'']);
 const recent=[['Ứng dụng','Kho','Mã','Ngày phát hành','Tại','Nước dẫn đầu','Hạng','Tăng mạnh','Hạng VN'],
  ...r.records.filter(a=>a.recent).map(a=>[a.name,storeNames[a.store],a.id,a.release.slice(0,10),a.releaseMarket,a.lead,a.best,a.burst?'Có':a.factors[4]==null?'Thiếu mốc':'Chưa đạt',scanGap(a)])];
 const line=c.complete+'/32 thị trường đủ hai bảng · '+c.positions.toLocaleString('vi-VN')+' vị trí · '+c.eligible+' hồ sơ đủ điều kiện · '+c.topTopics+' ngách trong danh sách đầu.';
 const notes=[c.gaps+' hồ sơ đạt tiêu chí chênh lệch, trong đó '+c.outside+' ngoài Top 100 và '+c.lower+' ở hạng 51–100 tại Việt Nam.',
  c.rare+' cặp ngách và kho có ít tên khớp tại Việt Nam và hiện diện nổi bật ở nước ngoài.',
  c.comparable?c.fast+' hồ sơ tăng nhanh, trong đó '+c.fresh+' mới phát hành. Có mốc so sánh ở '+c.comparable+'/'+c.foreign+' bảng quốc tế.':'Chưa có mốc cùng nguồn để xác định tăng hạng ở nước ngoài.',
  'Bước tiếp theo là kiểm tra nhu cầu và khả năng cung cấp sản phẩm tại Việt Nam. Điểm ưu tiên không dự báo doanh thu.'];
 const brief=['# Bản tin điều hành · TAKI App Intelligence', '',r.day+' · '+r.version,'',line,'',...notes.map(s=>'- '+s),'','## Hướng ưu tiên theo ngách',''];
 for(const [i,a] of picks.entries()){
  const g=scanPair(r,a);
  brief.push('### '+(i+1)+'. '+m(g.idea)+' · '+a.score+'/100','',m(g.promise),'',
   '**Tham chiếu** · '+m(a.name)+' · '+m(scanFact(a)),'',
   '**Đối tượng** · '+m(g.users),'','**Việc nên làm** · '+m(scanAction(a)),'',
   '**Mục tiêu thử** · Ít nhất 7/10 người dùng mới có thể '+m(g.goal)+'.','');
 }
 brief.push('## Phương pháp','',...r.guide.map(x=>'- '+x),'','Mã bản tin · '+r.id,'');
 const html=`<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>TAKI · Bản tin điều hành ${r.day}</title><style>
 *{box-sizing:border-box}body{font:16px/1.55 system-ui,sans-serif;background:#f2f6fc;color:#142947;margin:0}main{max-width:1080px;margin:auto;padding:26px}
 header{background:#102e64;color:white;padding:28px;border-radius:18px}header small{color:#a9d6ff;letter-spacing:.1em;font-weight:700}
 h1,h2,h3,p{margin:9px 0}section,article{background:#fff;border:1px solid #dae4f0;border-radius:14px;margin-top:14px;padding:20px;break-inside:avoid}
 .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:15px}b{color:#164dc0}span{display:inline-block;background:#e3f0ff;padding:3px 9px;border-radius:8px;color:#144e9f;font-weight:bold}
 .scroll{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px;text-align:left}td,th{padding:10px;border-bottom:1px solid #dee7f0}th{background:#eaf3ff}tr{break-inside:avoid}small{color:#40577a}
 @media print{body{background:white}main{padding:0}header,header small{background:white;color:#112e62}section{break-inside:auto}.scroll{overflow:visible}td,th{font-size:11px;padding:5px}}
 </style><main><header><small>TAKI APP INTELLIGENCE · ${r.day}</small><h1>Cơ hội từ thị trường quốc tế</h1><p>${h(line)}</p></header>
 <section><h2>Điều cần biết</h2>${notes.map(x=>'<p>'+h(x)+'</p>').join('')}</section><h2>Ưu tiên kiểm chứng</h2>
 <div class="grid">${picks.map(a=>{const g=scanPair(r,a);return `<article><span>${a.score}/100 · ${h(g.label)}</span><h3>${h(g.idea)}</h3><p>${h(g.promise)}</p><p><b>${h(a.name)}</b></p><small>${h(scanFact(a))}</small><p>${h(scanAction(a))}</p><p>Thử với 10 người. Mục tiêu là 7 người có thể ${h(g.goal)}.</p></article>`;}).join('')}</div>
 <section><h2>${top.length} hồ sơ ưu tiên</h2><div class="scroll"><table><thead><tr><th>STT</th><th>Ứng dụng</th><th>Ngách</th><th>Kho</th><th>Nổi bật</th><th>VN</th><th>Điểm</th></tr></thead><tbody>
 ${top.map((a,i)=>`<tr><td>${i+1}</td><td>${h(a.name)}</td><td>${h(scanPair(r,a).label)}</td><td>${storeNames[a.store]}</td><td>${a.lead} #${a.best}</td><td>${h(scanGap(a))}</td><td><b>${a.score}</b></td></tr>`).join('')}
 </tbody></table></div></section><section><h2>Phương pháp</h2>${r.guide.map(s=>'<p>'+h(s)+'</p>').join('')}</section></main></html>`;
 const csv=(name,rows)=>({name,content:builderCsv(rows)});
 return [{name:'00_BAN_TIN_CEO.html',content:html},{name:'01_dieu_hanh.md',content:brief.join('\n')},
  csv('02_top100.csv',[...index,...top.map(row)]),csv('03_chenh_lech_VN.csv',[...index,...gaps.map(row)]),
  csv('04_tang_nhanh.csv',changes),csv('05_thi_truong.csv',coverage),csv('06_ngach.csv',themes),csv('07_thu_hang.csv',matrix),
  {name:'08_du_lieu.json',content:JSON.stringify(r,null,2)},csv('09_app_moi.csv',recent)];
}


async function scannerSpec(db,day,body){
 const r=await scanEdition(db,day,{edition:body.edition});
 if(!body.edition||!r.created)throw problem(409,'Cần bản tin đã lưu trước khi tạo đặc tả.');
 const a=r.records.find(x=>x.ref===body.ref),g=a&&scanPair(r,a);
 if(!a?.eligible||!g)throw problem(422,'Cần hồ sơ đủ điều kiện trong bản tin đã chọn.');
 const t=nicheByKey(g.key);
 const pick={store:a.store,id:a.id,ref:a.ref,country:a.lead,rank:a.best,name:a.name,publisher:a.publisher,markets:a.reach+(a.vnRank&&a.vnRank<=100?1:0)};
 const cards=[pick,...g.refs.filter(x=>x.ref!==a.ref).slice(0,3)].map(x=>({...x,chart:r.markets.find(c=>c.country===x.country&&c.store===x.store).id,
  other:null,listing:null,feedback:null,keyword:null}));
 if(cards.length<2)throw problem(409,'Thiếu hồ sơ đối chiếu.');
 const config=builderDefaults(t);
 config.extra='Thử nghiệm tại Việt Nam. '+scanAction(a)+' Đối chiếu báo cáo 13 trước khi chốt sản phẩm.';
 const analysis=summarizeBuilder(cards,config,t);
 analysis.why=scanFact(a)+' '+scanAction(a)+' Cần phỏng vấn người dùng trước khi suy luận nguyên nhân.';
 const catalog={country:'VN',topic:t,day:r.day,briefId:r.id,key:g.key};
 const p=makeBuildFiles(catalog,cards,config,analysis);
 const marketLines=a.ranks.map(([k,rank,d1,d7])=>[regions[k][0],rank,d1,d7,r.markets.find(h=>h.store===a.store&&h.country===k).id]);
 const refs=cards.map((x,i)=>'### D'+(i+1)+' · '+bmd(x.name)+'\n\n'+regions[x.country][0]+' · '+storeNames[x.store]+' · #'+x.rank+' · [Trang ứng dụng]('+storePage({store:x.store,country:x.country},x.id)+')\n\nBảng nguồn · '+bmd(x.chart));
 p.files[0].content+='\nĐọc thêm **13_thi_truong.md**. Quốc gia của từng hồ sơ có trong tệp 02. Mục tiêu thử là Việt Nam.\n';
 p.files.find(f=>f.name.startsWith('02_')).content=['# 02 · Hồ sơ đối chiếu quốc tế','',r.day+' · Bảng miễn phí tổng hợp · '+g.label,
  '','Các hồ sơ thuộc cùng ngách theo tên. Thứ hạng ở những thị trường khác nhau không trực tiếp đo chênh lệch nhu cầu. Chưa xác nhận tính năng, giá và doanh thu thực của các ứng dụng.','',
  ...refs.flatMap(v=>[v,'']),'Dùng thương hiệu, hình ảnh và nội dung do nhóm tự tạo. Kiểm tra tên và nhu cầu tại Việt Nam trước khi triển khai.',''].join('\n');
 p.files.push({name:'13_thi_truong.md',title:'Thị trường và thử nghiệm',content:['# 13 · Kế hoạch kiểm chứng tại Việt Nam','',
  '**Đối tượng** · '+bmd(g.users),'',bmd(a.name)+' · '+bmd(scanFact(a)),'',
  'Điểm ưu tiên '+a.score+'/100 · Độ phủ '+a.known+'% · '+(g.local==null?'Thiếu Top 100 Việt Nam.':g.local+' tên cùng ngách trong Top 100 Việt Nam.'),'',
  bTable(['Thị trường','Hạng','Đổi 1 ngày','Đổi 7 ngày','Mã bảng'],marketLines),'',
  '## Thử nghiệm đầu tiên','',scanAction(a),'',
  '1. Kiểm tra khả năng tải, nội dung tiếng Việt, điều kiện đăng ký và mức giá công khai trên kho tại Việt Nam.',
  '2. Quan sát 10 người thuộc nhóm mục tiêu thực hiện tác vụ. Ghi lại cách họ giải quyết vấn đề hôm nay.',
  '3. Thử hai luồng với dữ liệu mô phỏng. '+bmd(analysis.test),
  '4. Chỉ xem xét vòng tiếp khi có ít nhất 7 người tự hoàn tất tác vụ. Đo riêng ý định trả phí.',
  '','Chưa thể kết luận thị trường trống chỉ từ một bảng xếp hạng. Mã báo cáo · '+r.id,''].join('\n')});
 p.metrics.files=p.files.length;
 return {source:r.id,day:r.day,ref:a.ref,key:g.key,name:t.name,files:p.files,metrics:p.metrics};
}

