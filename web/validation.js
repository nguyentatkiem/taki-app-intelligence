let val={};
const vaBtn=(label,act,arg='',cls='',glyph='')=>button(label,'va-'+act,arg,cls,glyph);
const vaStoreLink=(url,label)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
function validationHeader(dates){
 return `<div class="liveHead"><div><h1>Kiểm chứng nhu cầu</h1><span class="statusMsg">TAKI App Intelligence${detail.validation?' · '+dayText(detail.validation.day):''}</span></div>
 <div class="filters">${select('country','Quốc gia kiểm chứng',Object.entries(countryNames),state.country)}${select('day','Ngày bằng chứng',dates,state.day)}</div></div>`;
}
function validationView(){
 const b=detail.validation,c=b.counts,card=b.cards.find(x=>x.key===val.key)||b.cards[0];
 const stats=[['Ý tưởng có hồ sơ',c.ideas],['Nhận xét trong mẫu',c.samples],['Phản ánh 1–2 sao',c.low],['Hồ sơ có hai mốc giá',c.comparable]];
 const tabs=[['week','3 ý tưởng tuần này'],['evidence','Phiếu quyết định'],['prices','Giá và mô hình'],['queue','Hàng chờ']];
 const nav=`<div class="scBar">${stats.map(([l,v])=>'<div><span>'+esc(l)+'</span><strong>'+number(v)+'</strong></div>').join('')}</div>
 <div class="scTabs">${tabs.map(([k,l])=>vaBtn(l,'tab',k,val.tab===k?'active':'')).join('')}</div>`;
 if(!card)return '<div class="scApp">'+nav+panel('Chưa có ý tưởng trong ngày này',msg('Chọn thị trường hoặc ngày đã có bảng trả phí và doanh thu cao.'))+'</div>';
 const picker=select('va-key','Chọn ý tưởng',b.cards.map(x=>[x.key,x.name]),card.key);
 const body=val.tab==='week'?valWeek(b):val.tab==='queue'?valQueue(b):picker+(val.tab==='prices'?valPrices(card,b):valCard(card,b));
 return '<div class="scApp mrApp vaApp">'+nav+body+'</div>';
}
const valPrint=(b,key,label)=>vaStoreLink('/validation/'+b.country+'/'+b.day+'/'+key+'.html',label);
function valWeek(b){
 return panel('Ưu tiên kiểm chứng trong tuần',`<p>Đến ngày ${dayText(b.day)} · ${esc(countryNames[b.country])}. Ưu tiên bằng chứng cho tác vụ TAKI, sau đó mới xét sức mạnh thị trường.</p>`+
  b.picks.map((c,i)=>`<article class="mrPick"><small>Thử nghiệm ${i+1} · ${esc(c.label)}</small><h3>${esc(c.name)}</h3><p>${esc(c.promise)}</p><p><b>Thị trường ${c.marketScore}/100</b> · <b>Bằng chứng cho MVP ${c.evidenceScore}/100</b></p><p>${c.aligned} phản ánh liên quan đến tác vụ trong ${c.sample} nhận xét. ${esc(c.action)}</p>${vaBtn('Xem phiếu '+c.name,'open',c.key,'soft')}</article>`).join(''),valPrint(b,'week','Mở bản in 3 phiếu'));
}
function valCard(c,b){
 const examples=c.issues.map(i=>{
  const samples=i.quotes.slice().sort((a,b)=>Number(b.aligned)-Number(a.aligned)||String(b.at).localeCompare(String(a.at)));
  return `<details><summary>${esc(i.label)} · ${i.count} phản ánh · ${i.apps} mã app · ${i.products} nhóm sản phẩm (${i.productCoverage.unmatched} mã chưa ghép) · ${i.publishers} nhà phát hành</summary>
  ${samples.map(q=>`<blockquote><p>${esc(q.text)}</p><small>${esc(q.title)} · ${q.stars} sao · ${dayText(q.at.slice(0,10))}${q.match?' · Máy khớp “'+esc(q.match)+'”':''}${q.audit?' · R&D duyệt '+dayText(q.audit.at.slice(0,10))+' · '+(q.audit.relevant?'liên quan':'không liên quan')+' · '+esc(q.audit.reason):''} · ${vaStoreLink(q.url,'Nguồn cửa hàng')} · mã ${esc(q.reviewId)}</small></blockquote>`).join('')}</details>`;
 }).join('');
 return panel(c.name,`<p>${esc(c.audience)} · ${esc(c.promise)}</p>
 <div class="scFacts"><div><small>Thị trường</small><b>${c.marketScore}/100</b></div><div><small>Bằng chứng cho MVP</small><b>${c.evidenceScore}/100</b></div><div><small>Nhận xét liên quan đến tác vụ</small><b>${c.aligned}</b></div></div>
 <h3>Vấn đề người dùng gặp</h3><p>${c.sampled}/${c.apps.length} hồ sơ đã lấy mẫu trong 30 ngày. ${c.sample} nhận xét đăng trong 180 ngày, gồm ${c.low} phản ánh 1–2 sao. ${c.excluded} nhận xét thiếu ngày hợp lệ hoặc ngoài kỳ. Đã duyệt ${c.auditMetrics.reviewed} phản ánh điểm thấp, xác nhận ${c.auditMetrics.confirmed} phản ánh liên quan.</p>${examples||msg('Chưa có phản ánh điểm thấp trong mẫu có ngày hợp lệ.')}
 <h3>Đối thủ tham chiếu</h3>${table(['Ứng dụng','Kho','Bảng / danh mục','Hạng','Giá đã thấy'],c.apps.slice(0,5).map(a=>[vaStoreLink(a.url,a.title),storeNames[a.store],collections[a.collection][0]+' / '+categoryMap[a.category][0],'#'+a.best,esc(a.trend.current?.price||'Chưa rõ')]))}
 ${c.experimentResults?.tested?'<h3>Kết quả thử MVP</h3><p>'+c.experimentResults.tested+' phép thử có kết quả · '+c.experimentResults.sample+' lượt tham gia · '+c.experimentResults.completed+' lượt tự hoàn thành · '+c.experimentResults.paid+' lượt thực trả tiền.</p>':''}<h3>Bằng chứng còn thiếu</h3><ul>${c.gaps.map(g=>'<li>'+esc(g)+'</li>').join('')}</ul><h3>Phép thử ít tốn kém nhất</h3><p>${esc(c.action)}</p><p>${esc(c.price)}</p>
 <details><summary>Cách tính hai điểm</summary><p>Điểm thị trường gồm hạng tốt nhất (${c.marketParts[0]}/40), loại bảng (${c.marketParts[1]}/20), số nhà phát hành (${c.marketParts[2]}/20) và số ngày quan sát (${c.marketParts[3]}/20).</p>
 <p>Điểm cho MVP gồm số phản ánh có liên quan đến tác vụ (${c.evidenceParts[0]}/40), độ phủ nhà phát hành (${c.evidenceParts[1]}/30), chủ đề lặp ở nhiều nhà phát hành (${c.evidenceParts[2]}/20) và độ rộng mẫu (${c.evidenceParts[3]}/10). Toàn phiếu có ${c.productCoverage.groups} nhóm sản phẩm, gồm ${c.productCoverage.unmatched} mã chưa ghép. Hai mã chỉ được gộp khi đã xác nhận cùng sản phẩm. Tên nhà phát hành được chuẩn hóa theo hậu tố pháp nhân. Các nhận xét đã duyệt dùng kết luận mới nhất cho đúng nội dung và ý tưởng. Mẫu chưa duyệt dùng gợi ý của máy. Cần đọc câu gốc để xác nhận ý nghĩa.</p></details>`,button('Duyệt nhận xét','audit-open',c.key,'soft')+button('Thử nghiệm MVP','experiment-open',c.key,'soft')+valPrint(b,c.key,'Mở bản in A4')+vaBtn('Tải phiếu .md','download',c.key,'soft','Download'));
}
function valPrices(c,b){
 return panel('Giá và mô hình · '+c.name,'<p>Hai ngày quan sát gần nhất của từng mã trên cùng kho, cùng thị trường. Một trường vừa đọc được chỉ cho biết có thêm bằng chứng.</p>'+
 c.apps.map(a=>{
  const {current:p,prior,changes}=a.trend;
  const row=(label,k)=>[label,esc(prior?.[k]||'Chưa rõ'),esc(p?.[k]||'Chưa rõ')];
  return `<details><summary>${esc(a.title)} · ${storeNames[a.store]} · ${esc(p?.price||'Chưa rõ giá')} · ${p?dayText(p.day):'Chưa lấy hồ sơ'}</summary>
  ${table(['Tín hiệu',prior?dayText(prior.day):'Thiếu mốc trước',p?dayText(p.day):'Thiếu mốc mới'],[row('Giá tải','price'),row('Mua trong app','iap'),row('Quảng cáo','ads'),row('Thuê bao','subscription')])}
  <p>${prior?(changes.length?changes.map(x=>esc(x.label)+' · '+({new:'mới quan sát',changed:'giá trị niêm yết khác',missing:'thiếu thông tin ở mốc sau'}[x.kind])).join(' / '):'Các trường quan sát được giữ cùng giá trị.'):'Cần hai ngày có hồ sơ để đối chiếu.'} ${vaStoreLink(a.url,'Xem trang cửa hàng')}</p></details>`;
 }).join(''));
}
function valQueue(b){
 const states={pending:'Chờ cập nhật',cooldown:'Chờ nguồn mở lại',failed:'Nguồn lỗi',running:'Đang cập nhật',done:'Đã xử lý'};
 return panel('Nguồn đến hạn · '+b.queue.length,'<p>Lịch sáng xử lý tối đa 12 tác vụ, chia cho hồ sơ giá và nhận xét. Giá đến hạn sau một ngày, nhận xét sau ba ngày. Lượt lấy mẫu luân phiên giữa hai kho và các ngách. Nguồn từ chối hoặc giới hạn tần suất được lùi bảy ngày cho hồ sơ đó.</p>'+
 table(['Ứng dụng','Kho','Nguồn','Lần thấy gần nhất','Trạng thái',''],b.queue.slice(val.offset,val.offset+30).map(q=>[esc(q.title),storeNames[q.store],q.kind==='reviews'?'Nhận xét':'Giá và mô hình',dayText(q.last),esc((states[q.state]||q.state)+(q.detail?` · ${q.detail}`:``)),b.day===isoDay()&&q.available?vaBtn('Lấy nguồn','refresh',q.ref+'~'+q.kind,'link'):'—']))+
 (val.offset>0?vaBtn('Trang trước','prev','','soft'):'')+(val.offset+30<b.queue.length?vaBtn('Trang sau','next','','soft'):''));
}
document.addEventListener('change',e=>{if(e.target.dataset.field==='va-key'){val.key=e.target.value;render();}});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act^="va-"]');if(!el||!detail.validation||pending||hBusy)return;
 const b=detail.validation,act=el.dataset.act.slice(3),arg=el.dataset.arg;
 if(act==='tab'){val.tab=arg;render();return;}
 if(act==='open'){val.key=arg;val.tab='evidence';render();return;}
 if(act==='prev'||act==='next'){val.offset=Math.max(0,val.offset+(act==='next'?30:-30));render();return;}
 hWork(async alive=>{
  if(act==='download'){
   const r=await call('validation-brief',{day:b.day,key:arg});if(alive())bdDownload('TAKI_'+arg+'_'+b.day+'.md',r.text,'text/markdown;charset=utf-8');
  }else if(act==='refresh'){
   const q=b.queue.find(x=>x.ref+'~'+x.kind===arg);if(!q)return;
   const r=await call('validation-refresh',q,true);if(!alive())return;
   const refreshed=await call('validation',{day:b.day});if(!alive())return;
   detail.validation=refreshed;val.offset=Math.min(val.offset,Math.max(0,Math.floor((refreshed.queue.length-1)/30)*30));render();
   toast(r.status==='done'?'Đã lưu và đọc lại nguồn.':r.detail||'Nguồn đang được xử lý.');
  }
 });
});
