let healthSpan=30,healthAllMarkets=false,healthAlertsOnly=false;
const healthStatuses={
 observed:'Có bảng',missing:'Thiếu bảng đã lên lịch',unknown:'Chưa có nhật ký lịch',not_due:'Chưa đến lượt',
 pending:'Đang chờ lịch sáng',overdue:'Quá giờ, chưa có bảng',running:'Đang quét',error:'Lượt lấy nguồn bị lỗi',
 source_older:'Nguồn trả về ngày cũ',unscheduled:'Ngoài lịch'
};
function healthDataParams(){return {span:healthSpan};}
function healthDataHeader(){
 return '<div class="liveHead"><div><h1>Độ phủ dữ liệu</h1><span class="statusMsg">Lịch sử bảng xếp hạng theo ngày Việt Nam</span></div><div class="filters">'+select('country','Thị trường',Object.entries(countryNames),state.country)+select('store','Cửa hàng',Object.entries(storeNames),state.store)+'</div></div>';
}
function healthScopeTitle(r){return storeNames[r.store]+' · '+r.country+' · '+collections[r.collection][0]+' · '+categoryMap[r.category][0];}
function healthDataView(){
 const b=detail.healthdata,selected=b.selected,selectedRows=b.rows.filter(r=>r.store===state.store&&r.country===state.country);
 const dates=select('health-span','Cửa sổ theo dõi',['7','30','90'].map(n=>[n,n+' ngày']),String(healthSpan));
 const pick=select('health-scope','Loại bảng và danh mục',selectedRows.map(r=>[r.key,collections[r.collection][0]+' · '+categoryMap[r.category][0]]),selected.key);
 const kpis='<div class="grid kpis liveMetrics">'+[7,30,90].map(n=>metric(n+' ngày gần nhất',selected['days'+n]+'/'+n,'Số ngày có bảng nguồn','Calendar','#215cf7')).join('')+'</div>';
 const target=selected.country==='VN'&&selected.active&&selected.interval===1?
   '<p>Mục tiêu thử nghiệm tại Việt Nam là <b>28/30 ngày</b>. Hiện có '+number(selected.days30)+'/30 ngày, '+(selected.days30>=28?'đã đạt mục tiêu.':'còn thiếu '+(28-selected.days30)+' ngày để đạt mục tiêu.')+'</p>':'';
 const head=panel(healthScopeTitle(selected),'<p>'+esc(healthStatuses[selected.status])+' · Bảng gần nhất '+dayText(selected.latest)+'</p>'+kpis+target,
   '<div class="toolbar">'+pick+dates+'</div>');
 const notices=[];
 if(!b.firstPlanDay)notices.push('Đang chờ lần chạy theo lịch đầu tiên ghi nhật ký phạm vi phải quét.');
 else if(b.unrecorded.length)notices.push('Chưa có nhật ký chạy cho '+b.unrecorded.length+' ngày kể từ khi bắt đầu theo dõi lịch: '+b.unrecorded.slice(0,12).map(dayText).join(', ')+(b.unrecorded.length>12?'…':'')+'.');
 const overdue=b.rows.filter(r=>['overdue','error','source_older'].includes(r.status));
 if(overdue.length)notices.push('Có '+overdue.length+' bảng đã đến lịch và chưa có dữ liệu nguồn hôm nay.');
 if(selected.lastError)notices.push(selected.lastError);
 if(selected.retryReason&&selected.status!=='observed')notices.push(selected.retryReason+'.');
 const focus=panel('Lịch thu thập',notices.map(v=>'<p role="status">'+esc(v)+'</p>').join('')+
  '<p>Trong '+b.span+' ngày, nhật ký ghi '+selected.scheduled+' ngày đến lịch cho bảng này. Có '+selected.missing+' ngày đến lịch chưa có bảng. Sau 06:30 giờ Việt Nam, bảng đến lịch hôm nay còn thiếu sẽ hiện cảnh báo.</p>'+
  (selected.retry?button('Thử lấy bảng hôm nay','health-retry','','blue'):''));
 let visible=b.rows.filter(r=>healthAllMarkets||r.country===state.country);
 if(healthAlertsOnly)visible=visible.filter(r=>r.missing||['overdue','source_older','error'].includes(r.status));
 const choose='<div class="toolbar">'+button(healthAllMarkets?'Chỉ xem '+state.country:'Xem mọi thị trường','health-all','','soft')+button(healthAlertsOnly?'Xem cả bảng đủ dữ liệu':'Lọc bảng cần kiểm tra','health-alerts','','soft')+'</div>';
 const summary=panel('Các bảng theo dõi',choose+table(['Bảng','7 ngày','30 ngày','90 ngày','Thiếu theo lịch trong kỳ','Hôm nay'],
   visible.map(r=>[button(healthScopeTitle(r),'health-open',r.key,'link'),r.days7+'/7',r.days30+'/30',r.days90+'/90',number(r.missing),esc(healthStatuses[r.status])])));
 const rows=b.calendar.map(x=>[dayText(x.day),esc(healthStatuses[x.state]),x.depth?'Top '+number(x.depth):'—',
   x.id?button('Xem bảng','health-day',x.day,'link')+'<small>'+esc(x.source)+' · '+localized(x.captured)+'</small>':'—']);
 const archive=selected.store==='ios'?'<details><summary>Nhập tệp Apple RSS đã lưu</summary><p>Chọn tệp JSON gốc của đúng bảng và thị trường. TAKI ghi ngày cập nhật bên trong tệp.</p><input type="file" id="feedFile" accept="application/json,.json" aria-label="Tệp Apple RSS đã lưu"></details>':'';
 return head+focus+summary+panel('Từng ngày của bảng đã chọn','<p>Mỗi ngày chỉ tính một lần dù bảng có nhiều phiên bản. Ngày trước lần ghi lịch đầu tiên có thể có dữ liệu nhưng chưa biết bảng có đến lịch hay không.</p>'+archive+table(['Ngày nguồn','Trạng thái','Độ sâu','Bằng chứng'],rows));
}
function healthNavigate(key){
 const row=detail.healthdata?.rows.find(x=>x.key===key);
 if(row)navigate({page:'healthdata',store:row.store,country:row.country,category:row.category,collection:row.collection,day:'',app:''});
}
document.addEventListener('change',e=>{
 if(state.page!=='healthdata')return;
 if(e.target.dataset.field==='health-span'){healthSpan=Number(e.target.value);load();}
 if(e.target.dataset.field==='health-scope')healthNavigate(e.target.value);
});
document.addEventListener('click',async e=>{
 if(state.page!=='healthdata')return;
 const button=e.target.closest('[data-act]');if(!button||!detail.healthdata)return;
 const {act,arg}=button.dataset;
 if(act==='health-open')healthNavigate(arg);
 if(act==='health-day')navigate({page:'charts',day:arg,app:''});
 if(act==='health-all'){healthAllMarkets=!healthAllMarkets;render();}
 if(act==='health-alerts'){healthAlertsOnly=!healthAlertsOnly;render();}
 if(act==='health-retry')await mutate(async()=>{
  const result=await call('coverage-health-retry',{day:detail.healthdata.today},true);
  toast(result.matched?'Đã đối chiếu bảng ngày '+dayText(result.day):'Nguồn chỉ có bảng ngày '+dayText(result.day)+'.');
 });
});
