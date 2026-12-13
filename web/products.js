let productSelection=null,productSecondCountry='';
async function productsLoad(){
 const b=await call('products');
 const selection=productSelection;
 if(selection&&(!selection.linkId||b.links.some(x=>x.id===selection.linkId)))
  b.compare=await call('product-compare',{...selection,day:b.day,secondCountry:productSecondCountry});
 return b;
}
function productsHeader(){
 return '<div class="liveHead"><div><h1>Sản phẩm trên hai cửa hàng</h1><span class="statusMsg">App Store và Google Play</span></div><div class="filters">'+
 select('country','Thị trường',Object.entries(countryNames),state.country)+
 select('collection','Loại bảng',Object.entries(collections).map(([k,v])=>[k,v[0]]),state.collection)+
 select('category','Danh mục',Object.entries(categoryMap).map(([k,v])=>[k,v[0]]),state.category)+'</div></div>';
}
function productStoreCell(r){
 return '<a href="'+esc(r.url)+'" target="_blank" rel="noopener noreferrer">'+esc(r.name||r.id)+'</a><br><small>'+esc(r.publisher||'Chưa có nhà phát hành trong mẫu')+' · '+esc(r.id)+'</small>';
}
function productComparison(b){
 const c=b.compare;
 if(!c)return '';
 const reviews=r=>r?number(r.low)+' / '+number(r.sample)+' nhận xét 1–2 sao<br><small>'+localized(r.at)+'</small>':'Chưa có mẫu';
 const rows=c.rows.map(r=>[esc(countryNames[r.country])+' · '+esc(storeNames[r.store]),productStoreCell(r),
  r.rank?'#'+number(r.rank):r.chart?'Ngoài Top '+number(r.chart.depth):'Chưa có bảng',
  r.listing?.price?esc(r.listing.price)+'<br><small>'+localized(r.listing.at)+'</small>':'Chưa ghi nhận giá',
  esc(r.listing?.version||'—'),reviews(r.reviews)]);
 const changes=c.rows.flatMap(r=>r.updates.flatMap(u=>u.changes.map(x=>[
  esc(countryNames[r.country])+' · '+esc(storeNames[r.store]),localized(u.at),esc(x.label),esc(x.from),esc(x.to)])));
 const other=select('product-second','Đối chiếu thị trường thứ hai',[['','Một thị trường'],...Object.entries(countryNames).filter(([k])=>k!==b.country)],productSecondCountry);
 const confirm=c.link?'<p>Đã xác nhận '+localized(c.link.confirmed_at)+' · '+esc(c.link.basis)+'</p>'+
 '<details><summary>Gỡ liên kết</summary><form id="productRevoke" class="toolbar"><label><input type="checkbox" name="confirmed" required> Tôi xác nhận gỡ cặp đang xem</label><button class="btn">Gỡ cặp</button></form></details>':
 '<form id="productConfirm" class="toolbar"><label>Tên chung của sản phẩm<input name="name" required maxlength="160" value="'+esc(c.rows[0]?.name||'')+'"></label>'+
 '<label>Căn cứ đối chiếu<input name="basis" required maxlength="480" placeholder="Ví dụ: hai trang dẫn đến cùng website của sản phẩm"></label>'+
 '<label><input name="confirmed" type="checkbox" required> Tôi đã đối chiếu hai trang cửa hàng và xác nhận cùng sản phẩm</label><button class="btn blue">Lưu cặp đã xác nhận</button></form>';
 return panel(c.link?c.link.name:'Đối chiếu trước khi ghép',table(['Thị trường · kho','Ứng dụng','Hạng ngày '+dayText(c.day),'Giá niêm yết','Phiên bản','Mẫu review gần nhất'],rows)+
 '<p>Giá và review dùng lần ghi gần nhất đến ngày đang xem, giữ riêng đơn vị tiền tệ và mẫu của từng kho.</p>'+confirm,other)+
 panel('Thay đổi trang ứng dụng',changes.length?table(['Thị trường · kho','Lần quan sát','Trường thay đổi','Trước','Sau'],changes):
 msg('Chưa thấy thay đổi giữa các lần lưu trong phạm vi này.'));
}
function productsView(){
 const b=detail.products,n=b.counts;
 const dates=[['','Gần nhất'],...b.dates.map(d=>[d.day,dayText(d.day)])];
 const heads=b.charts.map(h=>esc(storeNames[h.store])+' · '+(h.chart?'Top '+number(h.chart.depth)+' · '+esc(h.chart.source):'Chưa có bảng cùng ngày')).join('<br>');
 const tally=b.charts.some(h=>h.chart)?'<p><strong>'+number(n.groups)+'</strong> nhóm sau khi gộp, từ '+number(n.listings)+' mã ứng dụng.</p>'+
 table(['Cách đếm','Số nhóm'],[['Cặp đã xác nhận, có mặt ở cả hai bảng',number(n.confirmedInBoth)],['Cặp đã xác nhận, có mặt ở một bảng',number(n.confirmedInOne)],['Mã chưa xác nhận cặp, mỗi mã tạm tính một nhóm',number(n.unmatched)]]):
 msg('Chưa có bảng để đếm ứng dụng cho phạm vi này.');
 const manual='<form id="productPreview" class="toolbar"><label>Mã App Store<input name="iosId" required maxlength="16" inputmode="numeric" placeholder="6749427319"></label>'+
 '<label>Mã Google Play<input name="androidId" required maxlength="200" placeholder="com.viettel.appviettel"></label><button class="btn blue">Đối chiếu hai mã</button></form>';
 const suggestions=b.suggestions.map((p,i)=>[esc(p.ios.name)+'<br><small>'+esc(p.ios.publisher||p.ios.id)+'</small>',esc(p.android.name)+'<br><small>'+esc(p.android.publisher||p.android.id)+'</small>',button('Đối chiếu','product-suggestion',String(i),'soft')]);
 return panel('Số sản phẩm trong hai bảng ngày '+dayText(b.day),'<p>'+heads+'</p>'+tally+'<p>Số đếm áp dụng các cặp đang được xác nhận, kể cả khi xem lại bảng cũ.</p>',select('day','Ngày dữ liệu',dates,state.day))+
 productComparison(b)+panel('Tra cứu cặp ứng dụng',manual)+panel('Cặp đã xác nhận',b.links.length?table(['Sản phẩm','Mã App Store','Mã Google Play',''],b.links.map(p=>[esc(p.name),esc(p.ios_id),esc(p.android_id),button('Xem hồ sơ','product-show',p.id,'soft')])):msg('Chưa có cặp đã xác nhận.'))+
 panel('Gợi ý theo tên trong hai bảng',suggestions.length?table(['App Store','Google Play',''],suggestions):msg('Chưa có ứng viên trùng tên trong hai bảng đã chọn.'));
}
async function productChoose(pair){
 await hWork(async alive=>{
  const b=detail.products,compare=await call('product-compare',{...pair,day:b.day,secondCountry:productSecondCountry});
  if(!alive())return;
  productSelection={...pair,requestId:crypto.randomUUID()};
  b.compare=compare;failure='';render();
  document.getElementById('productConfirm')?.scrollIntoView({block:'nearest'});
 });
}
document.addEventListener('change',async e=>{
 if(state.page!=='products'||e.target.dataset.field!=='product-second')return;
 productSecondCountry=e.target.value;await load();
});
document.addEventListener('click',async e=>{
 if(state.page!=='products'||!detail.products)return;
 const action=e.target.closest('[data-act^="product-"]');if(!action)return;
 const {act,arg}=action.dataset;
 if(act==='product-show')await productChoose({linkId:arg});
 if(act==='product-suggestion'){
  const p=detail.products.suggestions[Number(arg)];
  if(p)await productChoose({iosId:p.ios.id,androidId:p.android.id});
 }
});
document.addEventListener('submit',async e=>{
 const form=e.target;
 if(!['productPreview','productConfirm','productRevoke'].includes(form.id))return;
 e.preventDefault();const vals=new FormData(form);
 if(form.id==='productPreview'){await productChoose({iosId:String(vals.get('iosId')).trim(),androidId:String(vals.get('androidId')).trim()});return;}
 const c=detail.products?.compare;if(!c||!productSelection)return;
 const confirmed=vals.has('confirmed');
 if(form.id==='productConfirm')await mutate(async()=>{
  const link=await call('product-confirm',{iosId:c.pair.ios,androidId:c.pair.android,name:vals.get('name'),basis:vals.get('basis'),confirmed,requestId:productSelection.requestId},true);
  productSelection={linkId:link.id};toast('Đã xác nhận cặp sản phẩm.');
 });
 else if(c.link)await mutate(async()=>{await call('product-revoke',{linkId:c.link.id,confirmed},true);productSelection=null;toast('Đã gỡ liên kết.');});
});
