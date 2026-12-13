const meUiKinds={ad:'Quảng cáo',onboarding:'Màn hình lần đầu mở app',paywall:'Màn hình trả phí',downloads:'Lượt tải',revenue:'Doanh thu'};
function competitiveHeader(){
 return '<div class="liveHead"><div><h1>Đối thủ · Quảng cáo và doanh thu</h1><span class="statusMsg">Bằng chứng sáng tạo và ước tính theo tháng</span></div><div class="filters">'+select('store','Kho ứng dụng',Object.entries(storeNames),state.store)+select('country','Thị trường',Object.entries(countryNames),state.country)+'</div></div>';
}
function meUiLink(url,label){
 return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
}
function meUiInput(label,name,type='text',required=false,value=''){
 return '<label>'+esc(label)+'<input name="'+name+'" type="'+type+'" '+(required?'required ':'')+(type==='number'?'min="0" step="any" ':'')+'value="'+esc(value)+'"></label>';
}
function meUiSelect(label,name,choices){
 return '<label>'+esc(label)+'<select name="'+name+'">'+Object.entries(choices).map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('')+'</select></label>';
}
function meUiForm(mode,title,fields,label){
 return '<details><summary>'+esc(title)+'</summary><form data-me-form="'+mode+'" class="hImport">'+fields+'<p role="alert" class="diag" hidden></p><button class="btn blue">'+esc(label)+'</button></form></details>';
}
function competitivePage(){
 const board=detail.competitive, id=state.app||'';
 const appInput=meUiInput('Mã trên cửa hàng','appId','text',true,id);
 const provider=meUiInput('Tên nguồn / người quan sát','provider','text',true);
 const source=meUiInput('Liên kết tới bằng chứng gốc (HTTPS)','sourceUrl','url',true);
 const inputForms=meUiForm('asset','Ghi nhận quảng cáo hoặc màn hình',appInput+meUiSelect('Loại','kind',{ad:'Quảng cáo',onboarding:'Onboarding',paywall:'Paywall'})+
   meUiInput('Ngày ghi nhận từ nguồn','observedDay','date',true,isoDay())+meUiInput('Mã quảng cáo / mã màn hình ổn định','externalId','text',true)+
   meUiInput('Nội dung quan sát','label','text',true)+meUiInput('Tên chuỗi trải nghiệm','journey')+meUiInput('Bước trong chuỗi (từ 1)','step','number')+
   provider+source+meUiInput('Liên kết ảnh hoặc video có thể chia sẻ','mediaUrl','url')+'<label><input type="checkbox" name="unspecified"> Nguồn không ghi quốc gia</label>','Lưu bằng chứng')+
 meUiForm('estimate','Nhập ước tính lượt tải / doanh thu',appInput+meUiSelect('Chỉ số','kind',{downloads:'Lượt tải',revenue:'Doanh thu'})+
   meUiInput('Tháng của số liệu','month','month',true)+meUiInput('Ước tính giữa','point','number')+meUiInput('Cận dưới','low','number')+
   meUiInput('Cận trên','high','number')+meUiInput('Mã tiền tệ nếu là doanh thu (VD: USD)','currency')+meUiInput('Độ tin cậy theo nguồn','confidence')+
   meUiInput('Phương pháp mà nguồn công bố','method','text',true)+provider+source,'Lưu ước tính')+
 meUiForm('file','Nhập nhiều bản ghi JSON','<p>Chọn tệp UTF-8 chứa <code>{"rows":[…]}</code>. Các trường dùng cùng mẫu với hai biểu mẫu trên, bổ sung <code>store</code> (ios/android), <code>appId</code>, <code>country</code> và <code>provider</code> cho từng dòng. Tối đa 120 dòng. Tệp sai được trả lỗi trước khi ghi.</p><label>Tệp JSON<input type="file" name="sourceFile" accept=".json,application/json" required></label>','Nhập tệp');
 const credentials='<p>Peekly · '+(board.providers.peekly?'Đã đặt khóa API':'Chờ PEEKLY_API_KEY')+' · Asolytics · '+(board.providers.asolytics?'Đã đặt khóa API':'Chờ ASOLYTICS_PUBLIC_API_TOKEN')+'</p>';
 const paidOptions={...(board.providers.asolytics?{downloads:'Asolytics · Lượt tải',revenue:'Asolytics · Doanh thu'}:{}),...(board.providers.peekly?{ad:'Peekly · Quảng cáo',paywall:'Peekly · Paywall'}:{})};
 const sync=Object.keys(paidOptions).length?meUiForm('sync','Đồng bộ từ nhà cung cấp',appInput+meUiSelect('Nguồn / dữ liệu','kind',paidOptions)+
   meUiInput('Mã hồ sơ Peekly đã đối chiếu với app (dành cho Peekly)','providerId')+meUiInput('Tháng cần lấy (dành cho Asolytics)','month','month')+
   '<p>Asolytics gọi một chỉ số, một quốc gia, một tháng. Peekly lấy tối đa tám quảng cáo hoặc toàn bộ paywall của app theo API.</p><label><input type="checkbox" name="credits" required> Tôi xác nhận đúng app và đồng ý sử dụng hạn mức của tài khoản nhà cung cấp.</label>','Đồng bộ một lần'):'';
 const assetRows=board.assets.map(a=>[
   dayText(a.observed_day)+'<br><small>'+esc(a.date_basis==='retrieved'?'Ngày TAKI đọc nguồn':'Ngày theo nguồn')+'</small>',esc(a.app_id)+'<br><small>'+esc(a.country==='ZZ'?'Chưa xác định quốc gia':a.country)+'</small>',esc(meUiKinds[a.kind]),
   esc(a.label)+(a.media_url?'<br>'+meUiLink(a.media_url,'Mở ảnh / video'):''),
   esc(a.journey||'—')+(a.step!=null?' · Bước '+a.step:''),meUiLink(a.source_url,a.provider)]);
 const metricRows=board.monthly.map(m=>[esc(m.period),esc(m.app_id),esc(meUiKinds[m.metric]),
   m.point==null?'—':number(m.point),m.low==null?'—':number(m.low)+' – '+number(m.high),esc(m.currency||'lượt'),
   esc(m.confidence)+'<br><small>'+esc(m.method)+'</small>',meUiLink(m.source_url,m.provider)]);
 return panel('Phạm vi tra cứu','<form class="toolbar" data-me-form="filter">'+meUiInput('Lọc theo mã app','appId','text',false,id)+'<button class="btn soft">Áp dụng</button></form>')+
   panel('Dòng thời gian quảng cáo và màn hình',table(['Ngày','App / thị trường','Loại','Nội dung','Chuỗi / bước','Nguồn'],assetRows)+
     (board.moreAssets?'<p>Hiện 120 bằng chứng gần nhất. Lọc theo mã app để xem chi tiết.</p>':''))+
   panel('Lượt tải và doanh thu ước tính theo tháng',table(['Tháng','App','Chỉ số','Giá trị','Khoảng ước tính','Đơn vị','Độ tin cậy / phương pháp','Nguồn'],metricRows)+
     (board.moreMonthly?'<p>Hiện 120 bản ghi gần nhất. Lọc theo mã app để xem chi tiết.</p>':''))+
   panel('Bổ sung dữ liệu',inputForms+'<p>Có thể lấy chuỗi màn hình qua công cụ <code>get_app_onboarding</code> của '+meUiLink('https://peekly.app/mcp/chatgpt','Peekly MCP')+', sau đó nhập các bước cùng ngày chụp và liên kết nguồn. Mỗi bước dùng cùng tên chuỗi và số thứ tự riêng.</p>'+credentials+sync);
}
document.addEventListener('submit',async e=>{
 const f=e.target.closest('form[data-me-form]');if(!f)return;
 e.preventDefault();
 const mode=f.dataset.meForm,form=new FormData(f),values=Object.fromEntries(form);
 if(mode==='filter'){navigate({page:'competitive',app:String(values.appId||'').trim(),day:''});return;}
 const submit=f.querySelector('button'),alert=f.querySelector('[role=alert]'),start=ticket;
 if(submit.disabled)return;submit.disabled=true;alert.hidden=true;
 try{
   let result;
   if(mode==='sync'){
     result=await call('competitive-sync',{appId:values.appId,kind:values.kind,providerId:values.providerId,month:values.month,confirmCredits:form.has('credits')},true);
   }else{
     let rows;
     if(mode==='file'){
       const file=form.get('sourceFile');if(file.size>245000)throw Error('Tệp vượt 245 KB. Chia thành nhiều lần nhập.');
       const parsed=JSON.parse(await file.text());rows=Array.isArray(parsed)?parsed:parsed.rows;
     }else{
       const row={...values,store:state.store,country:form.has('unspecified')?'ZZ':state.country};
       for(const k of ['point','low','high','step'])if(k in row)row[k]=row[k]===''?null:Number(row[k]);
       rows=[row];
     }
     result=await call('competitive-import',{rows},true);
   }
   if(start!==ticket)return;
   toast((result.cached?'Lượt đã lưu trong ngày · ':'Đã xử lý · ')+result.saved+' bản ghi.');await load();
 }catch(error){if(start===ticket){alert.textContent=error.message;alert.hidden=false;}}
 finally{submit.disabled=false;}
});
