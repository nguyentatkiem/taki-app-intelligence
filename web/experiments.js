const experimentUiDecisions={continue:'Tiếp tục',iterate:'Sửa và thử lại',stop:'Dừng'};
let experimentOffset=0,experimentScope='',experimentFormContext=null;
function experimentParams(){
 const scope=[state.country,state.day,state.niche].join('/');
 if(experimentScope!==scope){experimentScope=scope;experimentOffset=0;}
 return {offset:experimentOffset};
}
function experimentOpen(country,day,key){
 experimentOffset=0;
 navigate({page:'experiments',country,day,niche:key,app:'',category:'all',collection:'top_free'});
}
function experimentHeader(){
 return '<div class="liveHead"><div><h1>Thử nghiệm MVP</h1><span class="statusMsg">Đối chiếu dự báo ban đầu với lượt tự hoàn thành và thực trả tiền.</span></div><div class="filters">'+
  select('country','Quốc gia',Object.entries(countryNames),state.country)+'</div></div>';
}
function experimentView(){
 const b=detail.experiments,r=b.report,selected=b.ideas.find(i=>i.key===state.niche);
 const unavailable=!!state.niche&&!selected;
 const placeholder=unavailable?'<option value="" selected disabled>Chọn một ý tưởng có phiếu</option>':'';
 const options=placeholder+b.ideas.map(i=>'<option value="'+esc(i.key)+'" '+(selected?.key===i.key?'selected':'')+'>'+esc(i.name)+'</option>').join('');
 const picker='<form id="experiment-date" class="toolbar"><label>Ngày phiếu <input type="date" name="day" max="'+isoDay()+'" value="'+esc(state.day)+'"></label><button class="btn">Áp dụng</button>'+button('Mọi ngày','experiment-all')+'</form>';
 const start=b.ideas.length?'<form id="experiment-select" class="toolbar"><label>Ý tưởng <select name="key" required>'+options+'</select></label><button class="btn blue">Bắt đầu phép thử</button></form>':msg('Thị trường và ngày đã chọn chưa có phiếu. Chọn một ngày có dữ liệu trong Kiểm chứng nhu cầu.');
 const baseline=panel('Bắt đầu từ phiếu kiểm chứng',picker+(unavailable?msg('Ý tưởng đã chọn chưa có phiếu kiểm chứng trong ngày này. Hãy đổi ngày hoặc chọn rõ một ý tưởng khác.'):'')+'<p>'+esc(countryNames[b.country])+' · Phiếu nguồn '+dayText(b.briefDay)+' · '+(b.frozen?'Đã chốt bộ điểm ban đầu.':'Lần tạo thử nghiệm đầu tiên sẽ chốt điểm và nội dung của toàn bộ phiếu trong ngày, kể cả ý tưởng chưa được đội chọn.')+'</p>'+start);
 const ranked=r.ideas.map(i=>[esc(i.idea_name),dayText(i.brief_day),i.evidence_score+'/100',i.market_score+'/100',i.tested+' / '+i.started,number(i.sample),number(i.completed),number(i.paid),i.payingRate==null?'—':number(Math.round(i.payingRate*1000)/10)+'%']);
 const leaderboard=panel('Ý tưởng điểm cao có khách trả tiền',r.ideas.length?
  '<p>'+r.withPayers+' / '+r.ideas.length+' ý tưởng có lượt thực trả tiền. '+r.withOutcomes+' ý tưởng đã có kết quả. Xếp theo điểm bằng chứng trước, sau đó điểm thị trường.</p>'+
  table(['Ý tưởng','Phiếu chốt','Bằng chứng','Thị trường','Đã đo / đã mở','Lượt thử','Tự hoàn thành','Trả tiền','Tỷ lệ trả tiền'],ranked)+
  '<p class="statusMsg">Mỗi ý tưởng dùng điểm của phiếu chốt đầu tiên trong phạm vi đang chọn. Số liệu cộng theo lượt tham gia. Dấu gạch thể hiện chưa có kết quả hoặc chưa có mẫu để tính tỷ lệ.</p>':
  msg('Sau khi mở thử nghiệm đầu tiên, bảng sẽ xếp tối đa 10 ý tưởng trong bộ phiếu đã chốt. Kết quả chưa đo để trống.'));
 const rows=b.trials.map(t=>[esc(t.idea_name),dayText(t.start_day),esc(t.owner),esc(t.hypothesis),
  t.decision?esc(experimentUiDecisions[t.decision])+' · '+number(t.paid)+'/'+number(t.sample)+' trả tiền':'Đang thử',
  button('Xem phiếu đã chốt','experiment-detail',t.id,'link')+(t.decision?'':button('Ghi kết quả','experiment-finish',t.id,'soft'))]);
 return baseline+leaderboard+panel('Nhật ký thử nghiệm',table(['Ý tưởng','Bắt đầu','Người phụ trách','Phép thử','Kết quả',''],rows)+
  (b.offset?button('Trang trước','experiment-prev'):'')+(b.more?button('Trang sau','experiment-next'):''));
}
function experimentStartForm(b,key){
 const idea=b.ideas.find(row=>row.key===key);if(!idea)return;
 experimentFormContext={id:crypto.randomUUID(),key,briefDay:b.briefDay,country:b.country};
 dialogForm('Bắt đầu · '+idea.name,'<p>Phiếu ngày '+dayText(b.briefDay)+' · Bằng chứng '+idea.evidenceScore+'/100 · Thị trường '+idea.marketScore+'/100</p>'+
  field('Người phụ trách','owner','','text',100)+field('Ngày bắt đầu thử','startDay',isoDay(),'date')+
  field('Phép thử và điều kiện để quyết định tiếp tục','hypothesis','','textarea',1000),'experiment-start-form');
}
function experimentFinishForm(t){
 experimentFormContext={id:t.id,revision:t.revision,country:t.country};
 const count=(name,label)=>'<label>'+label+'<input type="number" min="0" max="1000000" step="1" name="'+name+'" required></label>';
 dialogForm('Kết quả · '+t.idea_name,'<p>'+esc(t.hypothesis)+'</p>'+field('Ngày đo kết quả','resultDay',isoDay(),'date')+
  count('sample','Tổng lượt người tham gia')+count('completed','Lượt tự hoàn thành tác vụ')+count('paid','Lượt đã thực trả tiền')+
  '<label>Quyết định<select name="decision" required><option value="">Chọn quyết định</option>'+Object.entries(experimentUiDecisions).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>'+
  field('Bằng chứng tổng hợp và căn cứ quyết định (ví dụ mã báo cáo đối soát)','evidence','','textarea',1500)+
  '<p>Kiểm tra số trước khi chốt. Ghi mã tham chiếu hoặc số tổng hợp để tránh lưu dữ liệu nhận dạng khách hàng.</p>','experiment-finish-form');
}
async function experimentShow(id){
 try{
  const country=state.country,r=await call('experiment-detail',{id,country});
  if(state.page!=='experiments'||state.country!==country)return;
  const d=$('#dialog');
  const result=r.result_day?'<h3>Kết quả ngày '+dayText(r.result_day)+'</h3><p>'+number(r.sample)+' lượt thử · '+number(r.completed)+' tự hoàn thành · '+number(r.paid)+' thực trả tiền · '+esc(experimentUiDecisions[r.decision])+'</p><p>'+esc(r.evidence)+'</p>':'<p>Đang chờ kết quả thực địa.</p>';
  d.innerHTML='<article>'+heading(r.idea_name,button('Đóng','close','','link'))+
   '<p>'+esc(r.owner)+' · Bắt đầu '+dayText(r.start_day)+'</p><p>'+esc(r.hypothesis)+'</p>'+result+
   '<h3>Phiếu lưu lúc '+localized(r.frozen_at)+'</h3><pre style="white-space:pre-wrap;overflow-wrap:anywhere">'+esc(r.brief)+'</pre></article>';
  if(!d.open)d.showModal();
 }catch(error){toast(error.message);}
}
document.addEventListener('click',async event=>{
 const target=event.target.closest('[data-act^="experiment-"]');if(!target||pending)return;
 const {act,arg}=target.dataset;
 if(act==='experiment-open'){
  const v=detail.validation;if(v)experimentOpen(v.country,v.day,arg);return;
 }
 const b=detail.experiments;if(!b)return;
 if(act==='experiment-prev'||act==='experiment-next'){experimentOffset=Math.max(0,b.offset+(act==='experiment-next'?20:-20));await load();return;}
 if(act==='experiment-all'){navigate({page:'experiments',day:'',niche:'',app:''});return;}
 if(act==='experiment-detail'){await experimentShow(arg);return;}
 if(act==='experiment-finish'){
  const trial=b.trials.find(t=>t.id===arg);if(trial&&!trial.result_day)experimentFinishForm(trial);
 }
});
document.addEventListener('submit',async event=>{
 const form=event.target;if(!form.id.startsWith('experiment-'))return;
 event.preventDefault();
 const values=Object.fromEntries(new FormData(form)),b=detail.experiments;
 if(form.id==='experiment-date'){navigate({page:'experiments',day:values.day||'',app:'',niche:''});return;}
 if(form.id==='experiment-select'){if(b)experimentStartForm(b,values.key);return;}
 const ctx=experimentFormContext;if(!ctx)return;
 if(form.id==='experiment-start-form'){
  await mutate(()=>call('experiment-start',{...ctx,...values},true),()=>{$('#dialog').close();experimentOffset=0;toast('Đã lưu phiếu và mở thử nghiệm.');});return;
 }
 if(form.id==='experiment-finish-form'){
  await mutate(()=>call('experiment-finish',{...ctx,...values,sample:Number(values.sample),completed:Number(values.completed),paid:Number(values.paid)},true),()=>{$('#dialog').close();toast('Đã chốt kết quả thử nghiệm.');});
 }
});
