let rvState={};
const rvButton=(label,action,arg='',cls='',symbol='')=>button(label,'rv-'+action,arg,cls,symbol);
const rvDate=iso=>iso?new Date(iso).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'—';
function rvParams(r){return {appId:r.app.id,day:r.date,...(r.peer?{peerId:r.peer.id}:{})};}
function rvOverview(r){
 const a=r.app,f=r.feedback,p=r.profile,q=r.idea,e=r.evidence;
 const warning=r.signals.length?'Giá hiển thị trên kho. Chưa thể xác định doanh thu hay tỷ lệ người trả phí.':'Chưa xác nhận được giá và các hình thức kiếm tiền. Hãy lấy hồ sơ hoặc kiểm tra cửa hàng gốc.';
 const business=panel('Cách kiếm tiền',r.signals.map(s=>`<div class="rvLine"><div><b>${esc(s.name)}</b><small>${esc(s.source)}</small></div><strong>${esc(s.value)}</strong></div>`).join('')+'<p class="hNote">'+warning+'</p>');
 const feedback=panel('Người dùng phàn nàn gì?',(f?hFeedback(f):msg('Chưa có mẫu đánh giá trong 30 ngày tính đến ngày đang xem.'))+
   '<div class="nBtns">'+(r.date===isoDay()&&a.rank?rvButton(f?'Cập nhật mẫu':'Lấy nhận xét','review','','soft','RefreshCw'):'')+
    (a.rank&&r.date===isoDay()?rvButton('Đọc đánh giá','reviews','','link'):'')+'</div>');
 const prompt=panel('Hướng thử nghiệm',`<div class="rvIdea"><b>${esc(q.name)}</b><p>${esc(q.idea)}</p><p>${esc(q.hypothesis)}</p></div>`,rvButton('Xem kế hoạch','tab','strategy','link'));
 const ranks=panel('Vị trí cùng ngày',r.ranks.length?table(['Loại bảng','Danh mục','Hạng'],r.ranks.map(x=>[esc(collections[x.collection][0]),esc(categoryMap[x.category][0]),'<b>#'+x.rank+'</b>'])):msg('Chưa thấy mã này trong các bảng đã lưu cùng ngày.'),'<small>'+dayText(r.date)+'</small>');
 const audit=p?`<small class="rvSource">${esc(p.source)}${e.origin==='file'?' · Tệp nhập':''} · ${localized(e.at)} · Mã ${esc(e.id.slice(0,14))} · ${r.observations} lần lưu gần nhất</small>`:'';
 return '<div class="rvSplit"><div>'+business+prompt+'</div><div>'+feedback+ranks+'</div></div>'+audit;
}
function rvReleaseView(r){
 const change=r.updates.map(event=>`<section class="rvEvent"><strong>${localized(event.before)} đến ${localized(event.at)}</strong>${event.changes.map(x=>'<p>'+esc(x.label)+' · '+esc(x.from)+' → '+esc(x.to)+'</p>').join('')}</section>`).join('');
 const intro=r.scope.store==='ios'?'Lịch sử có thể bao gồm các bản phát hành trước khi TAKI bắt đầu theo dõi.':'Mỗi lần đọc Google Play chỉ lấy được bản hiện hành. Lịch sử sẽ dài thêm khi ghi nhận phiên bản khác.';
 const history=r.history.map((v,i)=>`<details class="rvVersion" ${i===0?'open':''}><summary><b>${esc(v.version)}</b><span>${rvDate(v.updated)} · ${esc(v.source)}</span></summary><p>${esc(v.notes||'Nguồn không cung cấp ghi chú.')}</p><small>Lưu ngày ${dayText(v.seenOn)} · ${esc(v.snapshot.slice(0,12))}</small></details>`).join('');
 return '<div class="rvSplit"><div>'+panel('Phiên bản đã ghi nhận · '+r.history.length,'<p class="hNote">'+intro+'</p>'+(history||msg('Chưa có dữ liệu phiên bản.')))+
 '</div><div>'+panel('Khoảng cách giữa các lần phát hành',r.median==null?msg('Cần ít nhất ba phiên bản có ngày công bố.'):'<p class="rvNumber">'+number(r.median)+' ngày</p><p class="hNote">Trung vị từ các mốc có ngày cập nhật trong lịch sử đã thu thập.</p>')+panel('Thay đổi TAKI ghi nhận',change||msg(r.observations<2?'Cần thêm một lần lưu để so sánh tên, phiên bản, giá và bộ ảnh.':'Chưa thấy khác biệt trong các trường có đủ dữ liệu.'))+'</div></div>';
}
function rvImages(r){
 const assets=r.profile?.assets||[],a=r.orientations;
 if(!assets.length)return panel('Ảnh giới thiệu',msg('Chưa có bộ ảnh ở thị trường này. Hãy chọn Lấy hồ sơ để kiểm tra trang cửa hàng.'));
 const cards=assets.map((x,i)=>`<button class="rvThumb" type="button" data-act="rv-image" data-arg="${i}"><span><img alt="Ảnh giới thiệu ${i+1}" loading="lazy" referrerpolicy="no-referrer" src="${esc(x.url)}"></span><b>Ảnh ${i+1}</b><small>${x.width&&x.height?x.width+' × '+x.height+' px':'Chưa rõ kích thước'}</small></button>`).join('');
 const counts=[a.portrait+' ảnh dọc',a.landscape+' ảnh ngang',a.square+' ảnh vuông',a.unknown+' chưa rõ kích thước'].filter(x=>!x.startsWith('0 '));
 return panel('Bộ ảnh trên '+r.profile.layout,'<p class="hNote">'+counts.join(' · ')+' · Kích thước theo kho. Chọn ảnh để phóng to.</p><div class="rvGallery">'+cards+'</div>'+
 '<div class="rvIdea rvVisual"><b>Gợi ý kiểm tra bố cục</b>'+r.visualAdvice.map(x=>'<p>'+esc(x)+'</p>').join('')+'</div><p class="hNote">Phân tích dựa trên kích thước, hướng ảnh và nhóm sản phẩm. Nội dung màn hình bên trong app cần kiểm tra riêng.</p>');
}
function rvCompare(r){
 const choices=[['','Tự chọn theo nhóm'],...r.peers.map(x=>[x.id,'#'+x.rank+' · '+x.name])];
 const p=r.profile,b=r.peer;
 let out=!b?msg('Chọn thêm một ứng dụng trong cùng bảng để đối chiếu.'):table(['Chỉ số',r.app.name,b.name],[
  ['Hạng trong bảng',r.app.rank?'#'+r.app.rank:'—','#'+b.rank],
  ['Ngày lấy hồ sơ',rvDate(r.evidence?.at),rvDate(b.at)],
  ['Phiên bản',esc(p?.releases[0]?.version||'—'),esc(b.version||'—')],
  ['Giá tải',esc(p?.price||'—'),esc(b.price||'—')],
  ['Tín hiệu khác',esc(r.signals.filter(v=>v.name!=='Giá tải').map(x=>x.name).join(' · ')||'—'),esc(b.signals.filter(v=>v.name!=='Giá tải').map(x=>x.name).join(' · ')||'—')],
  ['Số ảnh',number(p?.assets.length),number(b.images)]
 ]);
 if(b)out+=`<div class="rvActions">${r.date===isoDay()?rvButton(b.at?'Cập nhật đối chiếu':'Lấy hồ sơ đối chiếu','peer','','soft','RefreshCw'):''}${rvButton('Mở đối thủ này','open',b.id,'link')}</div><p class="hNote">${b.related?'Tên hai app khớp cùng một nhóm. Cần kiểm tra xem khách hàng và tác vụ có tương đồng.':'Ứng dụng được chọn trong cùng bảng xếp hạng.'}</p>`;
 const search=r.date===isoDay()?`<form id="rvKeyword" class="rvActions"><input type="search" name="term" value="${esc(rvState.term||r.idea.term)}" maxlength="120" aria-label="Từ khóa đối chiếu" required><button class="btn blue" type="submit">Quét từ khóa</button></form>`:'';
 const rank=n=>n?'<b>#'+n+'</b>':'—';
 const rows=r.keywords.map(k=>[esc(k.term),rank(k.rank),rank(k.peerRank),rank(k.prior),delta(k.delta),number(k.depth),rvDate(k.at),dayText(k.priorDay)]);
 return panel('Đối chiếu ứng dụng',out,select('rv-peer','Chọn đối thủ',choices,r.peer?.id||''),'rvCompare')+
 panel('Vị trí từ khóa ASO',search+'<p class="rvText">'+esc(r.idea.aso)+'</p>'+(rows.length?table(['Từ khóa','App chính','Đối thủ','App lần trước','Thay đổi','Số kết quả','Lần quét','Mốc trước'],rows):msg('Chưa có lượt quét từ khóa trong 30 ngày.'))+'<p class="hNote">Tối đa 50 từ khóa gần nhất cùng kho và quốc gia. Dấu “—” khi thiếu mốc, chưa chọn đối thủ hoặc mã nằm ngoài mẫu. Thay đổi so với lần quét gần nhất thuộc ngày trước đó có dữ liệu. Có thể bao gồm kết quả quảng cáo.</p>');
}
function rvStrategy(r){
 const x=r.idea;
 return panel('Đề xuất khác biệt · '+x.name,`<div class="rvIdea"><b>${esc(x.audience)}</b><p>${esc(x.idea)}</p></div><div class="rvSplit"><div><h3>Bằng chứng</h3><p>${esc(x.why)}</p><p>${esc(x.aso)}</p><h3>Giả thuyết</h3><p>${esc(x.hypothesis)}</p></div><div><h3>Phép thử đầu tiên</h3><p>${esc(x.experiment)}</p><p>${esc(x.pass)}</p><p>${esc(x.stop)}</p><h3>Cách thử giá</h3><p>${esc(x.pricing)}</p></div></div><p class="hNote">Đây là đề xuất dựa trên từ điển ngách, xếp hạng tìm kiếm và mô hình phân loại nhận xét. Hãy kiểm chứng trước khi đầu tư.</p><div class="rvActions">${r.app.rank?rvButton('Tạo hồ sơ kiểm chứng','task','','blue','FlaskConical'):''}${x.topic?button('Dựng sản phẩm','bd-start',x.topic,'soft','WandSparkles'):''}${rvButton('Tải báo cáo .md','export','','soft','FileDown')}</div>`,'','rvStrategy');
}
function rivalView(){
 const r=detail.rival;
 if(!r)return failure?'':noData();
 const a=r.app,p=r.profile,key=[r.scope.store,r.scope.country,r.date,a.id].join('/');
 if(rvState.key!==key)rvState={key,tab:'overview',term:''};
 const isCurrent=r.date===isoDay();
 const action=rvButton(r.monitoring?'Dừng theo dõi':'Theo dõi hồ sơ','track','',r.monitoring?'soft':'',r.monitoring?'BellRing':'Bell')+rvButton('Tải .md','export','','','FileDown')+
 (isCurrent?rvButton(p?'Cập nhật hồ sơ':'Lấy hồ sơ','capture','','blue','RefreshCw'):'');
 const list=r.tracked.filter(x=>x.id!==a.id);
 const tag=p?.publisher||a.publisher||'Chưa có nhà phát hành';
 const head=`<section class="box rvTop">
 <div class="rvTopBar"><div class="rvSelect">${appSelector()}${list.length?select('rv-monitors','Hồ sơ theo dõi',[['','Đang theo dõi · '+r.tracked.length],...list.map(x=>[x.id,x.title])],''):''}</div><div class="rvActions">${action}</div></div>
 <div class="rvIdentity">${nLogo(a)}<div><h2>${esc(p?.title||a.name)}</h2><p>${esc(tag)} · <a href="${esc(p?.sourceUrl||storeUrl(a))}" target="_blank" rel="noopener noreferrer">${esc(a.id)} ${icon('ExternalLink',14)}</a></p></div></div>
 ${p?.subtitle?'<p class="rvSub">'+esc(p.subtitle)+'</p>':''}
 <div class="rvStamp">${r.evidence?esc(p.source)+' · '+localized(r.evidence.at)+(r.evidence.origin==='file'?' · Tệp đã nhập':'')+(r.evidence.day!==r.date?' · Dữ liệu gần nhất trước ngày xem':''):isCurrent?'Chọn Lấy hồ sơ để lưu giá, phiên bản và ảnh từ kho.':'Không có hồ sơ đã lưu đến ngày này.'}${r.monitoring?' · Đang theo dõi hằng ngày':''}</div>
 ${isCurrent?'<details class="rvImport"><summary>Nhập hồ sơ từ tệp</summary><p>Tệp JSON do chương trình thu thập TAKI xuất trong ngày. Chỉ dùng tệp từ nguồn tin cậy. Hệ thống kiểm tra mã app, kho, ngày và quốc gia.</p><input id="rvImport" type="file" accept=".json,application/json" aria-label="Tệp hồ sơ"></details>':''}
 </section>`;
 const cards=[
  ['Thứ hạng',a.rank?'#'+a.rank:'—',dayText(r.date),'Trophy'],
  ['Phiên bản',p?.releases[0]?.version||'—',r.history.length+' phiên bản đã thấy','History'],
  ['Điểm cửa hàng',p?.rating?number(p.rating)+' ★':a.rating>0?number(a.rating.toFixed(2))+' ★':'—',p?.ratings!=null?number(p.ratings)+' lượt chấm':'Chưa rõ lượng đánh giá','Star'],
  ['Từ khóa có hạng',r.keywords.filter(k=>k.rank).length+' / '+r.keywords.length,'Trong 30 ngày','Search']
 ];
 const summary='<div class="hCards rvKpi">'+cards.map(([label,n,h,ic])=>'<div><span>'+icon(ic,16)+esc(label)+'</span><b>'+esc(n)+'</b><small>'+esc(h)+'</small></div>').join('')+'</div>';
 const tabs=[['overview','Tổng quan','LayoutDashboard'],['release','Phiên bản','History'],['images','Ảnh · '+(p?.assets.length||0),'AppWindow'],['aso','So sánh & ASO','Search'],['strategy','Tạo khác biệt','Lightbulb']];
 const bar='<div class="hTabs rvTabs">'+tabs.map(([k,t,ic])=>rvButton(t,'tab',k,rvState.tab===k?'selected':'',ic)).join('')+'</div>';
 return head+summary+bar+({overview:rvOverview,release:rvReleaseView,images:rvImages,aso:rvCompare,strategy:rvStrategy})[rvState.tab](r);
}

async function rvReload(alive,extra={}){
 const r=detail.rival;
 const out=await call('rival',{...rvParams(r),...extra});if(!alive())return;
 detail.rival=out;failure='';render();
}
async function rvCapture(alive,peer=false,file){
 const r=detail.rival;
 const result=await call('rival-capture',{appId:peer?r.peer.id:r.app.id,day:r.date,file},true);
 if(!alive())return;
 await rvReload(alive);
 if(alive())toast(result.cached?'Đang dùng bản đã lưu trong 6 giờ gần đây.':'Đã lưu và kiểm tra hồ sơ.');
}
function rvImage(i){
 const list=detail.rival.profile.assets,a=list[i];if(!a)return;
 hDialog('Ảnh '+(i+1)+' / '+list.length,`<div class="rvViewer"><img src="${esc(a.url)}" referrerpolicy="no-referrer" alt="Ảnh giới thiệu ${i+1}"></div><div class="hFooter">${i>0?rvButton('Trước','image',i-1):''}<a class="btn" target="_blank" rel="noreferrer" href="${esc(a.url)}">Mở ảnh gốc</a>${i+1<list.length?rvButton('Tiếp','image',i+1,'soft'):''}</div>`);
}
document.addEventListener('change',e=>{
 const el=e.target,field=el.dataset.field;
 if(field==='rv-peer')hWork(alive=>rvReload(alive,{peerId:el.value}));
 if(field==='rv-monitors'&&el.value)navigate({page:'rivals',app:el.value,day:''});
 if(el.id==='rvImport'&&el.files[0]){
  const file=el.files[0];el.value='';
  hWork(async alive=>{
   if(file.size>115000)throw Error('Tệp hồ sơ vượt giới hạn.');
   let record;try{record=JSON.parse(await file.text());}catch{throw Error('Tệp không phải JSON hợp lệ.');}
   if(!record||typeof record!=='object'||Array.isArray(record))throw Error('Dữ liệu nhập không hợp lệ.');
   if(alive())await rvCapture(alive,false,record);
  });
 }
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='rvKeyword')return;
 e.preventDefault();
 const term=new FormData(e.target).get('term').trim();if(!term)return;rvState.term=term;
 hWork(async alive=>{
  await call('keyword',{term,appId:detail.rival.app.id},true);
  if(alive())await rvReload(alive);
 });
});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act^="rv-"]');if(!el||hBusy||pending)return;
 const {act,arg}=el.dataset,r=detail.rival;
 if(act==='rv-open'){
  if($('#dialog').open)$('#dialog').close();
  navigate({page:'rivals',app:arg});return;
 }
 if(!r)return;
 if(act==='rv-tab'){rvState.tab=arg;render();return;}
 if(act==='rv-image'){rvImage(Number(arg));return;}
 if(act==='rv-reviews'){navigate({page:'reviews',app:r.app.id});return;}
 if(act==='rv-task'){
  const p=r.idea;
  taskForm(r.app.id,null,{title:p.name,hypothesis:p.hypothesis+' '+p.experiment,measure:p.pass,stop_rule:p.stop});return;
 }
 hWork(async alive=>{
  if(act==='rv-capture'||act==='rv-peer')return rvCapture(alive,act==='rv-peer');
  if(act==='rv-export'){
   const doc=await call('rival-md',rvParams(r));if(alive())nDownload(doc.filename,doc.markdown);return;
  }
  if(act==='rv-track'){
   const status=await call('rival-monitor',{appId:r.app.id,enabled:!r.monitoring},true);
   if(alive()){await rvReload(alive);toast(status.enabled?'Đã bật theo dõi hồ sơ mỗi ngày.':'Đã dừng theo dõi. Các bản cũ được giữ lại.');}
  }
  if(act==='rv-review'){
   await call('reviews',{appId:r.app.id,chartId:r.chartId},true);if(alive())await rvReload(alive);
  }
 });
});

