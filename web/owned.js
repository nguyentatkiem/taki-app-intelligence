const ownedFilters={ownedStore:'',ownedRegion:'',ownedApp:'',from:'',to:'',offset:0};
const ownedLabels={apple_app_units:'Đơn vị app thuần (Apple)',apple_proceeds:'Khoản thu ước tính của nhà phát triển (Apple)',user_installs:'Lượt cài theo người dùng',user_uninstalls:'Lượt gỡ theo người dùng',device_installs:'Lượt cài theo thiết bị',device_uninstalls:'Lượt gỡ theo thiết bị',device_upgrades:'Lượt cập nhật thiết bị',active_devices:'Thiết bị đang hoạt động có cài app'};
function ownedLoad(){return call('owned',ownedFilters);}
function ownedHeader(){return '<div class="liveHead"><div><h1>App của tôi</h1><span class="statusMsg">App Store Connect và Google Play Console</span></div></div>';}
function ownedPicker(name,label,items,value){
  return '<label>'+esc(label)+' <select name="'+name+'">'+items.map(([k,v])=>'<option value="'+esc(k)+'"'+(k===value?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
}
function ownedView(){
  const b=detail.owned;if(!b)return msg('Đang tải báo cáo của nhà phát hành…');
  const f=ownedFilters,opts=b.apps.filter(a=>!f.ownedStore||a.store===f.ownedStore).map(a=>[a.app_key,storeNames[a.store]+' · '+(a.title||a.app_key)]);
  const picker='<form class="toolbar" id="ownedFilter">'+ownedPicker('ownedStore','Kho',[['','Cả hai kho'],...Object.entries(storeNames)],f.ownedStore)+
    ownedPicker('ownedApp','Ứng dụng',[['','Tất cả ứng dụng'],...opts],f.ownedApp)+ownedPicker('ownedRegion','Thị trường',[['','Mọi thị trường'],...b.regions.map(r=>[r,countryNames[r]||r])],f.ownedRegion)+
    ['from','to'].map((k,i)=>'<label>'+(i?'Đến':'Từ')+' <input type="date" name="'+k+'" value="'+esc(f[k])+'"></label>').join('')+'<button class="btn blue">Lọc dữ liệu</button></form>';
  const importBox='<form id="ownedImport" class="toolbar"><label>Tệp báo cáo gốc <input type="file" required name="report" accept=".csv,.txt,.tsv,.gz"></label>'+
    ownedPicker('reportType','Loại báo cáo',[['apple_sales','Apple · Summary Sales Daily'],['play_installs','Play · Installs by Country']],'apple_sales')+
    '<label data-owned-vendor>Vendor Number của Apple <input inputmode="numeric" name="vendor" maxlength="18" placeholder="Lấy từ tên S_D_…"></label><button class="btn blue">Nhập báo cáo</button></form><p class="statusMsg">Tải tệp gốc đầy đủ. Bản nhập lại thay kỳ tương ứng của cùng tài khoản. Hỗ trợ TSV/CSV, UTF-8/UTF-16, GZip và tối đa 1,15 triệu ký tự sau giải nén.</p><p data-owned-status role="status"></p>';
  const summaries=b.summary.map(s=>[esc(storeNames[s.store]),esc(ownedLabels[s.metric]||s.metric),s.total===null?'Xem theo từng ngày':number(s.total),esc(s.unit==='count'?'lượt':s.unit==='units'?'đơn vị':s.unit),dayText(s.first_day)+' – '+dayText(s.last_day)]);
  const rows=b.rows.map(r=>[dayText(r.day),esc(storeNames[r.store]),esc(r.title||r.app_key),esc(r.region),esc(ownedLabels[r.metric]||r.metric),number(r.value)+' '+esc(['count','units'].includes(r.unit)?'':r.unit),r.rank?'#'+number(r.rank):'—']);
  const paging=(b.offset?button('Trang trước','owned-prev'):'')+(b.more?button('Trang sau','owned-next'):'');
  const imported=b.imports.map(r=>[esc(storeNames[r.store]),esc(r.period),number(r.source_rows),localized(r.imported_at)]);
  return panel('Số liệu từ tài khoản nhà phát hành',picker+(b.summary.length?table(['Kho','Chỉ số','Giá trị trong kỳ','Đơn vị','Kỳ có dữ liệu'],summaries):msg(b.imports.length?'Chưa có chỉ số khớp bộ lọc.':'Chưa có dữ liệu. Nhập báo cáo gốc hoặc cấu hình bộ lấy báo cáo tự động.')))+
    panel('Đối chiếu với hạng Top miễn phí',table(['Ngày','Kho','Ứng dụng','Nước','Chỉ số','Giá trị','Hạng tổng hợp'],rows)+paging+'<p class="statusMsg">Hạng là quan sát trên bảng miễn phí cùng ngày và quốc gia. Ô trống khi chưa có hạng xác minh. Khoản thu Apple tính theo từng đồng tiền gốc, có thể khác quyết toán. Thiết bị đang hoạt động hiển thị theo ngày.</p>')+
    panel('Nhập báo cáo nhà phát hành',importBox)+panel('Các kỳ nhập gần nhất',table(['Nguồn','Kỳ','Dòng nguồn','Lần cập nhật'],imported));
}
async function ownedFile(file){
  if(!file||!file.size||file.size>4000000)throw Error('Chọn báo cáo dưới 4 MB trước khi giải nén.');
  let bytes=new Uint8Array(await file.arrayBuffer());
  if(bytes[0]===31&&bytes[1]===139){
    if(!globalThis.DecompressionStream)throw Error('Hãy giải nén GZip rồi chọn tệp TSV hoặc CSV.');
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
    const chunks=[];let total=0;
    while(true){const {value,done}=await reader.read();if(done)break;total+=value.length;if(total>3200000){await reader.cancel();throw Error('Tệp vượt giới hạn giải nén.');}chunks.push(value);}
    bytes=new Uint8Array(await new Blob(chunks).arrayBuffer());
  }
  const encoding=bytes[0]===255&&bytes[1]===254?'utf-16le':bytes[0]===254&&bytes[1]===255?'utf-16be':'utf-8';
  const text=new TextDecoder(encoding,{fatal:true}).decode(bytes);
  if(text.length>1150000)throw Error('Tệp vượt 1,15 triệu ký tự.');
  return text;
}
document.addEventListener('change',e=>{
  const form=e.target.closest('#ownedImport');if(!form)return;
  if(e.target.name==='reportType')form.querySelector('[data-owned-vendor]').hidden=e.target.value!=='apple_sales';
  if(e.target.name==='report'){
    const name=e.target.files?.[0]?.name||'',vendor=/^S_D_(\d+)_\d{8}/i.exec(name);
    if(vendor){form.elements.vendor.value=vendor[1];form.elements.reportType.value='apple_sales';}
    else if(/^installs_.*_country\.csv/i.test(name))form.elements.reportType.value='play_installs';
    form.querySelector('[data-owned-vendor]').hidden=form.elements.reportType.value!=='apple_sales';
  }
});
document.addEventListener('submit',async e=>{
  const form=e.target;if(form.id!=='ownedFilter'&&form.id!=='ownedImport')return;
  e.preventDefault();const fields=new FormData(form);
  if(form.id==='ownedFilter'){
    Object.assign(ownedFilters,Object.fromEntries(fields),{offset:0});await load();return;
  }
  const status=document.querySelector('[data-owned-status]'),button=form.querySelector('button');
  if(button.disabled)return;button.disabled=true;status.textContent='Đang đọc và kiểm tra báo cáo…';
  try{
    const reportText=await ownedFile(fields.get('report'));
    const receipt=await call('owned-import',{reportType:fields.get('reportType'),vendor:fields.get('vendor'),reportText},true);
    ownedFilters.offset=0;toast('Đã nhập '+number(receipt.sourceRows)+' dòng nguồn.');await load();
  }catch(error){status.textContent=error.message;}
  finally{button.disabled=false;}
});
document.addEventListener('click',async e=>{
  const act=e.target.closest('[data-act]')?.dataset.act;
  if(act!=='owned-prev'&&act!=='owned-next')return;
  ownedFilters.offset=Math.max(0,ownedFilters.offset+(act==='owned-next'?80:-80));await load();
});
