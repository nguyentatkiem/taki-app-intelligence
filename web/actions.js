function keywords(){
 const scan=detail.search,app=activeApp(),rank=scan?.rows.find(a=>a.id===app?.id)?.rank;
 const search=`<form id="keywordForm" class="toolbar"><input type="search" required maxlength="120" name="term" aria-label="Từ khóa" placeholder="Ví dụ: game offline" value="${esc(keyword)}"><button class="btn blue">${state.day&&state.day!==isoDay()?'Tra lịch sử':'Quét từ khóa'}</button></form><div class="choices">${data.keywords.map(k=>button(k.term,'keyword',k.term,k.term===keyword?'soft':'')).join('')}</div>`;
 return panel('Kiểm tra vị trí tìm kiếm',search,app?appSelector():'')+(scan?panel('Kết quả cho “'+scan.term+'”',`<p>${esc(app?.name||'Ứng dụng mục tiêu')} · ${rank?'Hạng #'+rank:'Chưa thấy trong '+scan.rows.length+' kết quả'}</p><small>Vị trí quan sát trên nguồn tìm kiếm · ${localized(scan.observed_at)} · Chưa xác định vị trí quảng cáo.</small>`+table(['Vị trí','Ứng dụng','Mã'],scan.rows.map(a=>['#'+a.rank,esc(a.name),esc(a.id)]))):msg(state.day&&state.day!==isoDay()?'Chưa có kết quả đến hết ngày đã chọn.':'Nhập từ khóa để lưu kết quả theo thị trường.'));
}
function reviews(){
 const a=activeApp();if(!a)return noData();const scan=detail.review;
 let body=msg('Chưa lưu nhận xét cho ứng dụng này.');
 if(scan){
 const low=scan.rows.filter(r=>r.stars<=2),counts=new Map();
 for(const r of low)counts.set(r.topic,(counts.get(r.topic)||0)+1);
 body=`<p><b>${scan.rows.length} nhận xét</b> · ${scan.rows[0]?.via==='apple_file'?'Tệp RSS Apple · ':''}Lấy lúc ${localized(scan.observed_at)} · ${low.length} nhận xét 1–2 sao.</p>`+
 (low.length?table(['Chủ đề do mô hình phân loại','Số nhận xét 1–2 sao','Tỷ lệ trong mẫu thấp sao'],[...counts].sort((a,b)=>b[1]-a[1]).map(([topic,n])=>[esc(topic),n,Math.round(100*n/low.length)+'%'])):'')+scan.rows.map(r=>`<article class="review"><small>${'★'.repeat(r.stars)} · ${esc(r.topic)} · ${localized(r.at)}</small><p>${esc(r.text)}</p></article>`).join('');
 }
 if(state.day&&state.day!==isoDay())return panel('Đánh giá đến '+dayText(state.day)+' · '+a.name,body,appSelector());
 return panel('Đánh giá · '+a.name,body+appleReviewImport(a),appSelector()+(!a.external&&scan&&reviewDraft(a,scan)?button('Soạn phiếu từ nhận xét','draft',a.id,'soft','Sparkles'):'')+button(scan?'Cập nhật nhận xét':'Lấy nhận xét','reviewScan',a.id,'blue','RefreshCw'));
}
function watches(){
 const matches=data.watches.map(w=>({w,a:data.rows.find(a=>a.id===w.app_id)})).filter(({w,a})=>a?.delta!=null&&Math.abs(a.delta)>=w.threshold);
 return panel('Ứng dụng đã theo dõi',table(['Ứng dụng','Hạng','Ngưỡng cảnh báo',''],data.watches.map(w=>{const a=data.rows.find(x=>x.id===w.app_id);return [a?identity(a):esc(w.title),a?'#'+a.rank:'Ngoài bảng',button(w.threshold+' bậc','threshold',w.app_id,'link'),button('Bỏ theo dõi','watch',w.app_id)]})),button('Chọn từ bảng','page','charts','soft'))+panel('Cảnh báo trong ngày',!data.prior?msg('Cần thêm bảng của ngày liền trước.'):matches.length?table(['Ứng dụng','Thay đổi','Ngưỡng'],matches.map(({a,w})=>[identity(a),delta(a.delta),w.threshold])):msg('Chưa có ứng dụng vượt ngưỡng đã đặt.'));
}
const statuses={draft:'Bản nháp',testing:'Đang kiểm chứng',closed:'Đã kết luận'};
function opportunities(){return panel('Hồ sơ kiểm chứng',data.tasks.length?table(['Cơ hội','Người phụ trách','Hạn','Trạng thái',''],data.tasks.map(t=>[esc(t.title),esc(t.owner),dayText(t.due),statuses[t.status],button('Mở hồ sơ','edit',t.id,'link')])):msg('Tạo hồ sơ từ một ứng dụng trong bảng. Mỗi hồ sơ lưu tham chiếu đến bằng chứng gốc.'),button('Săn cơ hội','page','hunter','soft','Radar')+(activeApp()&&!activeApp().external?button('Tạo cơ hội','task',activeApp().id,'blue','Plus'):''));}
function reports(){
 if(!data.chart)return noData();const report=data.reports[0];
 return panel('Bản tin ngày '+dayText(data.chart.data_day),`<p>${storeNames[state.store]} · ${countryNames[state.country]} · ${data.chart.depth} vị trí · ${data.prior?'Có bảng so sánh':'Chưa có dữ liệu ngày liền trước'}</p><div class="marketActions">${button('Lập bản tin từ số liệu','report','rules','blue','Newspaper')}${data.modelReady?button('Biên tập bằng mô hình AI','report','llm','soft','Sparkles'):''}${button('Xuất CSV','csv','','','FileDown')}${button('In / PDF','print','','','Printer')}</div>`)+(report?panel(report.title,`<small>${esc(report.mode)} · ${localized(report.generated)}</small>`+report.focus.map(a=>`<div class="run"><div><b>${esc(a.name)} · #${a.rank}</b><p>${esc(a.question)}</p><small class="evidenceId">${esc(a.chartId)}</small></div>${button('Hồ sơ','app',a.id,'link')}</div>`).join('')):msg('Lập bản tin để lưu và xem lại trên các thiết bị.'));
}
function admin(){return schedulePanel()+panel('Nguồn thu thập',table(['Nguồn','Dữ liệu'],[['Apple Marketing Tools và iTunes RSS','Tối đa 100 vị trí'],['Google Play','Tối đa 200 vị trí'],['iTunes Search / Google Play Search','Vị trí khi tìm từ khóa'],['Nhận xét cửa hàng','Tối đa 50 nhận xét gần nhất']]),button('Lấy bảng hiện tại','scan','','blue','RefreshCw'))+panel('Lượt chạy · '+storeNames[state.store],table(['Bắt đầu','Trạng thái','Kết quả'],data.runs.map(r=>[localized(r.started_at),esc(({running:'Đang chạy',ok:'Đã lưu',imported:'Đã nhập RSS',error:'Nguồn lỗi'})[r.status]),['ok','imported'].includes(r.status)?'Đã lưu bảng':esc(r.detail||'Đang lấy nguồn')])))+panel('Phân tích AI',`<p>Mô hình Naive Bayes gắn chủ đề cho nhận xét từ các ví dụ tiếng Việt, Anh và Nhật. Khi bằng chứng ngôn ngữ yếu, mô hình ghi “Chưa rõ”.</p><p>Mô hình sinh văn bản · <b>${data.modelReady?'Đã cấu hình':'Chưa cấu hình'}</b>. Các thống kê thứ hạng tính từ dữ liệu cửa hàng.</p>`);}
function content(){return ({factory:factoryView,healthdata:healthDataView,reviewaudit:auditView,products:productsView,experiments:experimentView,aso:asoView,studio:studioView,competitive:competitivePage,owned:ownedView,visibility:visibilityView,overview,charts,trends:charts,apps:profile,compare,publishers,keywords,reviews,watches,opportunities,reports,admin,validation:validationView,money:moneyView,scanner:scView,business:biView,builder:builderView,rivals:rivalView,niches:nicheView,hunter:hunterView,global:globalView,assistant:assistantView,discover:discoverView})[state.page]();}
function field(title,key,value='',type='text',limit=600){
 return `<label>${title}${type==='textarea'?`<textarea name="${key}" required maxlength="${limit}">${esc(value)}</textarea>`:`<input type="${type}" name="${key}" required maxlength="${limit}" value="${esc(value)}">`}</label>`;
}
function dialogForm(title,content,id){const d=$('#dialog');d.innerHTML=`<form id="${id}">${heading(title,button('Đóng','close','','link'))}${content}<div class="formEnd"><button class="btn blue">Lưu</button></div></form>`;d.showModal();}
let editing;
function taskForm(id,t,proposal){
 const a=data.rows.find(a=>a.id===id);editing=t||{app_id:id,chart_id:data.chart.id};
 dialogForm(t?'Hồ sơ kiểm chứng':'Tạo cơ hội từ '+a.name,`<small class="evidenceId">Bằng chứng · ${esc(editing.chart_id)}</small>${button('Xem bằng chứng gốc','evidence','','link')}<div id="proof"></div>`+field('Tên cơ hội','title',t?.title||proposal?.title||'Nghiên cứu '+a.name,'text',160)+field('Giả thuyết và phép thử','hypothesis',t?.hypothesis||proposal?.hypothesis||'','textarea')+field('Người phụ trách','owner',t?.owner||proposal?.owner||'Nhóm R&D')+field('Hạn kiểm chứng','due',t?.due||isoDay(),'date')+field('Tiêu chí đạt','measure',t?.measure||proposal?.measure||'')+field('Tiêu chí dừng','stop_rule',t?.stop_rule||proposal?.stop_rule||'')+`<label>Trạng thái<select name="status">${Object.entries(statuses).map(([k,v])=>`<option value="${k}" ${t?.status===k?'selected':''}>${v}</option>`).join('')}</select></label><label>Kết quả / lý do kết luận<textarea name="conclusion" maxlength="1200">${esc(t?.conclusion||'')}</textarea></label>`,'taskForm');
}
function downloadCsv(){
 const rows=['charts','trends'].includes(state.page)?filtered():data.rows,chart=state.page==='trends'&&signal==='out'?data.prior:data.chart;if(!chart)return;
 const content=[['Kho','Thị trường','Loại bảng','Danh mục','Ngày bảng','Nguồn','Hạng','Mã','Tên','Nhà phát hành','Hạng trước','Biến động','Mã bằng chứng'],...rows.map(a=>[state.store,state.country,collections[state.collection][0],categoryMap[state.category][0],chart.data_day,chart.source,a.rank,a.id,a.name,a.publisher,a.previous??'',a.delta??'',chart.id])];
 const safe=v=>{let s=String(v??'');if(typeof v==='string'&&/^[=+@\t\r-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 const url=URL.createObjectURL(new Blob(['\uFEFF'+content.map(r=>r.map(safe).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='TAKI_'+state.store+'_'+state.country+'_'+state.collection+'_'+state.category+'_'+chart.data_day+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
async function mutate(work,done){
 if(pending)return;pending=true;document.querySelectorAll('#view button,dialog button').forEach(b=>b.disabled=true);
 try{await work();if(done)done();await load();}
 catch(err){const d=$('#dialog');if(d.open){let box=d.querySelector('[role=alert]');if(!box){box=document.createElement('p');box.setAttribute('role','alert');box.className='diag';d.querySelector('.formEnd').before(box);}box.textContent=err.message;}else{failure=err.message;render();}}
 finally{pending=false;document.querySelectorAll('button:disabled').forEach(b=>b.disabled=false);$('#view')?.removeAttribute('aria-busy');}
}
document.addEventListener('click',async event=>{
 const target=event.target.closest('[data-act]');if(!target)return;const {act,arg}=target.dataset;
 if(act==='menu'){document.body.classList.toggle('openNav');return;}
 if(act==='evidence'){try{const proof=await call('evidence',{appId:editing.app_id,chartId:editing.chart_id});$('#proof').textContent=dayText(proof.data_day)+' · #'+proof.rank+' · '+proof.title;}catch(err){$('#proof').textContent=err.message;}return;}
 if(act==='close'){$('#dialog').close();return;}
 if(act==='page'){if(arg==='assistant'&&state.page!=='assistant')thread=[];query='';signal='all';sort=arg==='trends'?'rise':'rank';perPage=20;navigate(['aso','studio','competitive','owned','visibility','healthdata','reviewaudit','products','experiments'].includes(arg)?{page:arg,app:'',day:'',category:'all',collection:'top_free'}:['money','validation'].includes(arg)?{page:arg,app:'',day:'',category:'all',collection:'top_paid'}:arg==='scanner'?{page:'scanner',day:'',app:'',category:'all',collection:'top_free'}:['niches','builder','business'].includes(arg)?{page:arg,app:'',category:'all',collection:'top_free'}:arg==='hunter'?{page:arg,app:''}:{page:arg});return;}
 if(act==='app'){navigate({page:'apps',app:arg});return;}if(act==='day'){navigate({day:arg,page:'charts'});return;}
 if(act==='reload'){await load();return;}
 if(act==='scan'){await mutate(()=>call('collect',{},true),()=>{toast('Đã lưu bảng nguồn.');if(state.day)navigate({day:''},true);});return;}
 if(act==='print'){window.print();return;}if(act==='csv'){downloadCsv();return;}
 if(act==='more'){perPage+=20;$('#results').innerHTML=chartResults();return;}
 if(act==='publisher'){publisher=arg;render();return;}
 if(act==='unpick'){selected=selected.filter(id=>id!==arg);await load();return;}
 if(act==='watch'){await mutate(()=>call('watch',{appId:arg,chartId:data.rows.some(x=>x.id===arg)?data.chart?.id:null,enabled:!watched(arg)},true));return;}
 if(act==='threshold'){dialogForm('Ngưỡng cảnh báo',`<input type="hidden" name="appId" value="${esc(arg)}">${field('Số bậc tăng hoặc giảm','threshold',watched(arg).threshold,'number')}`,'thresholdForm');return;}
 if(act==='draft'){const a=activeApp(),proposal=reviewDraft(a,detail.review);if(proposal)taskForm(a.id,null,proposal);return;}
 if(act==='task'){taskForm(arg);return;}if(act==='edit'){const t=data.tasks.find(t=>t.id===arg);taskForm(t.app_id,t);return;}
 if(act==='reviewScan'){await mutate(()=>call('reviews',{appId:arg,chartId:data.rows.some(x=>x.id===arg)?data.chart?.id:null},true),()=>toast('Đã lưu nhận xét.'));return;}
 if(act==='keyword'){keyword=arg;await load();return;}
 if(act==='report'){await mutate(()=>call('report',{mode:arg},true),()=>toast('Đã lưu bản tin.'));return;}
});
document.addEventListener('submit',async event=>{
 event.preventDefault();const f=event.target,body=Object.fromEntries(new FormData(f));
 if(f.id==='keywordForm'&&state.day&&state.day!==isoDay()){keyword=body.term.trim();await load();return;}
 if(f.id==='keywordForm')await mutate(()=>call('keyword',{term:body.term},true),()=>keyword=body.term.trim());
 if(f.id==='taskForm')await mutate(()=>call('opportunity',{...body,appId:editing.app_id,chartId:editing.chart_id,taskId:editing.id,revision:editing.revision},true),()=>{$('#dialog').close();navigate({page:'opportunities'});toast('Đã lưu hồ sơ trên máy chủ.');});
 if(f.id==='thresholdForm')await mutate(()=>call('watch',{...body,enabled:true,chartId:data.chart?.id},true),()=>$('#dialog').close());
});
document.addEventListener('input',event=>{if(event.target.id==='query'){query=event.target.value;perPage=20;$('#results').innerHTML=chartResults();}});
document.addEventListener('change',async event=>{
 const el=event.target,key=el.dataset.field,v=el.value;
 if(el.dataset.choose){const id=el.dataset.choose;if(el.checked&&!selected.includes(id)&&selected.length<5)selected.push(id);else if(!el.checked)selected=selected.filter(x=>x!==id);else toast('Tối đa 5 ứng dụng trong một nhóm.');render();return;}
 if(key==='compareAdd'){if(selected.length>=5)toast('Tối đa 5 ứng dụng.');else if(v)selected.push(v);await load();return;}
 if(['store','country','collection','category'].includes(key))navigate({[key]:v,app:'',day:''});if(key==='day')navigate({day:v,app:''});if(key==='app'){thread=[];navigate({app:v});}
 if(key==='signal'||key==='order'){if(key==='signal')signal=v;else sort=v;render();}
});
window.addEventListener('popstate',load);load();
