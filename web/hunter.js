// The scope is controlled by the global store, chart, country, date and category selectors.
const hunterFilters=()=>({term:'',filter:'all',maxRank:'200',order:'score',floor:'0',page:0,tab:'local'});
let hArchiveOnLoad=false;
let huntUI=hunterFilters(),huntKey='',hDraft=null,hEvidence=null,hBusy=false,hJump=null;
const hHasFeedback=a=>Boolean(a.feedback?.total);
const hAction=(name,act,arg='',cls='',symbol='')=>button(name,'h-'+act,arg,cls,symbol);
const hArg=appId=>({appId,chartId:detail.hunt.chart.id,day:detail.hunt.chart.data_day});
function hReason(a){
 const f=a.feedback,parts=[];
 if(f?.count>=3)parts.push(esc(f.topic)+' · '+f.count+'/'+f.total);
 if(a.entered)parts.push('Vào Top 50');
 if(a.daily>=20)parts.push('Tăng '+a.daily+' bậc');
 if(a.age!=null&&a.age<90)parts.push(a.age+' ngày tuổi');
 if(a.rating!=null&&a.rating<4)parts.push(number(a.rating.toFixed(2))+' ★');
 if(a.reach>1)parts.push(a.reach+' thị trường');
 if(!parts.length)parts.push(f?.total?f.low+'/'+f.total+' đánh giá 1–2 sao':'Chưa có nhận xét');
 return parts.slice(0,2).join('<br>');
}
function hLocal(){
 const u=huntUI,r=detail.hunt,needle=norm(u.term);
 const test={
  all:()=>true,sample:hHasFeedback,pain:a=>a.feedback?.count>=3,ads:a=>a.feedback?.ads>=3,
  recent:a=>a.age!==null&&a.age<90,rating:a=>a.rating!==null&&a.rating<4,
  weekly:a=>a.week>=30,small:a=>a.publisherCount!==null&&a.publisherCount<10,
  signal:a=>a.signal,global:a=>a.reach>=3
 }[u.filter];
 const apps=r.items.filter(a=>a.rank<=Number(u.maxRank)&&a.score>=Number(u.floor)&&test(a)&&norm([a.name,a.id,a.publisher,a.genre].join(' ')).includes(needle));
 if(u.order==='rank')apps.sort((a,b)=>a.rank-b.rank);
 if(u.order==='reach')apps.sort((a,b)=>b.reach-a.reach);
 if(u.order==='pain')apps.sort((a,b)=>(b.feedback?.count||0)-(a.feedback?.count||0));
 if(u.order==='age')apps.sort((a,b)=>(a.age??Infinity)-(b.age??Infinity));
 const size=12,start=u.page*size;
 const rows=apps.slice(start,start+size).map(a=>[
   identity(a).replace('data-act="app"','data-act="h-inspect"'),
   `<button class="hScore" data-act="h-inspect" data-arg="${esc(a.id)}"><b>${a.score}<small>/100</small></b><i style="--score:${a.score}%"></i></button>`,
   '<b>#'+a.rank+'</b>',delta(a.week),a.reach+' / '+a.measured,
   '<span class="hReason">'+hReason(a)+'</span>',
   hAction('Phân tích','inspect',a.id,'soft','ScanSearch')
 ]);
 const paging=`<div class="hPages"><small>${apps.length?start+1+'–'+Math.min(apps.length,start+size)+' trong '+apps.length+' ứng dụng':'Không có kết quả'}</small><div class="row">${u.page?hAction('Trước','prev','','','ArrowLeft'):''}${start+size<apps.length?hAction('Tiếp','next','','','ChevronRight'):''}</div></div>`;
 return (rows.length?table(['Ứng dụng','Ưu tiên','Hạng','7 ngày','Số nước','Ghi nhận',''],rows):msg('Chưa có ứng dụng đủ điều kiện. Thử bỏ bớt bộ lọc hoặc chọn bảng khác.'))+paging;
}
function hSignals(r){
 const d=r.digest;
 const intro='<p class="hNote">Tối đa 10 ứng dụng theo số nước có tín hiệu, chuỗi tăng rồi đến thứ hạng tốt nhất. Điều kiện ở từng nước là tăng ít nhất 20 bậc trong một ngày, mới vào Top 50 hoặc tăng 3 ngày liên tiếp.</p>';
 if(!d.comparable)return intro+msg('Đã có bảng của '+d.countries+' thị trường ngày '+dayText(d.day)+'. Cần thêm bảng ngày liền trước từ cùng nguồn để xác định biến động.');
 if(!d.shortlist.length)return intro+msg('Đã đối chiếu '+d.comparable+' thị trường. Chưa có app đạt điều kiện.');
 return intro+table(['Ứng dụng','Số nước có tín hiệu','Hạng cao nhất','Thị trường và biến động'],d.shortlist.map(a=>[
  identity({...a,publisher:a.id}).replace('data-act="app"','data-act="h-market"').replace('data-arg="','data-arg="'+a.signals[0].country+'|'),
  number(a.signals.length),'#'+a.best,
  '<div class="hChips">'+a.signals.map(s=>hAction(s.country+' · #'+s.rank+' · '+[s.entered?'Vào Top 50':'',s.delta>=20?'↑ '+s.delta:'',s.streak>=3?'Tăng 3 ngày':''].filter(Boolean).join(' · '),'market',s.country+'|'+a.id,'soft')).join('')+'</div>'
 ]));
}
function hArchive(){
 const list=detail.specs||[];
 return '<p class="hNote">100 bản lưu gần nhất trên '+esc(storeNames[state.store])+' tại '+esc(countryNames[state.country])+', gồm tất cả danh mục và ngày dữ liệu. Mỗi phiên bản giữ nguyên bằng chứng khi lưu.</p>'+
 (list.length?table(['Tên dự án','App tham chiếu','Danh mục','Ngày dữ liệu','Lưu lúc',''],list.map(s=>[
  '<b>'+esc(s.title)+'</b>',esc(s.app_name),esc(categoryMap[s.category][0]),dayText(s.data_day),localized(s.created_at),hAction('Mở bản lưu','saved',s.id,'soft','FileText')
 ])):msg('Chưa có đặc tả đã lưu. Chọn Phân tích → Tạo đặc tả → Xem trước → Lưu phiên bản.'));
}
function hunterView(){
 const r=detail.hunt;if(!r)return msg('Chưa tải được danh sách cơ hội.');
 if(huntKey!==scopeSignature){huntUI=hunterFilters();huntKey=scopeSignature;}
 if(hArchiveOnLoad){hArchiveOnLoad=false;huntUI.tab='specs';}
 if(state.app&&!hJump){hJump=state.app;const hash=new URLSearchParams(location.hash.slice(1));hash.delete('a');history.replaceState(null,'','#'+hash);state.app='';}
 if(hJump&&r.items.some(a=>a.id===hJump)){
   const id=hJump;hJump=null;huntUI.tab='local';setTimeout(()=>{if(detail.hunt===r)hWork(alive=>hInspect(id,alive));},0);
 }else hJump=null;
 const u=huntUI,sampled=r.items.filter(hHasFeedback),issues=sampled.filter(a=>a.feedback.count>=3).length;
 const cards=[
  ['Ứng dụng',r.items.length,'Vị trí trong bảng','Table2'],
  ['Đã đọc nhận xét',sampled.length,number(sampled.reduce((n,a)=>n+a.feedback.total,0))+' nhận xét trong mẫu','MessagesSquare'],
  ['Vấn đề lặp lại',issues,'≥ 3 đánh giá thấp cùng chủ đề','Target'],
  ['Có thể so sánh',(r.digest?.comparable||0)+' / '+(r.digest?.countries||0),'Thị trường có hai ngày liền nhau','Globe2']
 ];
 const summary=`<div class="hCards">${cards.map(([label,value,note,symbol])=>`<div><span>${icon(symbol,16)} ${label}</span><b>${value}</b><small>${note}</small></div>`).join('')}</div>`;
 const tabs=`<div class="hTabs">${[['local','Ưu tiên nghiên cứu','Radar'],['signals','Tăng nhanh quốc tế','TrendingUp'],['specs','Kho đặc tả · '+(detail.specs||[]).length,'Archive']].map(([key,label,ic])=>hAction(label,'tab',key,u.tab===key?'selected':'',ic)).join('')}</div>`;
 if(u.tab==='specs')return summary+tabs+panel('Đặc tả đã lưu',hArchive(),button('Bộ đặc tả Builder','bd-archive-open','','soft','Archive'));
 if(!r.chart)return tabs+noData();
 if(u.tab==='signals')return summary+tabs+panel('Tăng nhanh · '+dayText(r.digest.day),hSignals(r));
 const actions=hAction('Cách tính điểm','rules','','link','CircleHelp')+(r.chart.data_day===isoDay()?hAction('Lấy nhận xét 3 app','batch','','soft','RefreshCw'):'');
 const search=`<div class="hFilters"><label class="hSearch">${icon('Search')}<input type="search" id="hTerm" aria-label="Tìm ứng dụng" placeholder="Tên, mã, nhà phát hành" value="${esc(u.term)}"></label>`+
 select('h-filter','Tín hiệu',[['all','Mọi tín hiệu'],['sample','Đã có nhận xét'],['pain','Chủ đề lặp lại'],['ads','≥ 3 lời chê quảng cáo'],['recent','Ra mắt dưới 90 ngày'],['rating','Dưới 4 sao'],['weekly','Tăng ≥ 30 bậc / 7 ngày'],['small','< 10 app cùng NPH'],['signal','Đang tăng nhanh'],['global','Có mặt ở ≥ 3 nước']],u.filter)+
 select('h-maxRank','Phạm vi',[['200','Mọi hạng'],['10','Top 10'],['50','Top 50'],['100','Top 100']],u.maxRank)+
 select('h-floor','Điểm tối thiểu',[['0','Mọi mức điểm'],['20','Từ 20 điểm'],['30','Từ 30 điểm'],['40','Từ 40 điểm'],['60','Từ 60 điểm']],u.floor)+
 select('h-order','Sắp xếp',[['score','Ưu tiên cao nhất'],['rank','Hạng tốt nhất'],['reach','Phủ nhiều nước'],['age','Mới phát hành'],['pain','Nhiều phàn nàn cùng chủ đề']],u.order)+hAction('Đặt lại','reset','','link')+'</div>';
 const note='<p class="hNote">Điểm dựa trên 6 tiêu chí. Chỉ cộng phần có bằng chứng.'+(!r.week?' Chưa có mốc 7 ngày.':'')+' Dấu “—” biểu thị thiếu dữ liệu.</p>';
 return summary+tabs+panel('Chọn ứng dụng để phân tích',search+note+'<div id="hRows">'+hLocal()+'</div>',actions,'hBox');
}
function hDialog(title,body){
 const d=$('#dialog');
 d.innerHTML=`<section class="hDialog">${heading(title,button('Đóng','close','','link','X'))}<div class="hBody">${body}</div><p class="diag" role="alert" hidden></p></section>`;
 if(!d.open)d.showModal();d.scrollTop=0;
}
async function hWork(work){
 if(hBusy||pending)return;hBusy=true;
 const d=$('#dialog'),seq=ticket,scope=d.open?d:$('#view');
 const buttons=scope?.querySelectorAll('button:not([data-act=close])')||[];
 buttons.forEach(b=>b.disabled=true);scope?.setAttribute('aria-busy','true');
 const alive=()=>seq===ticket&&(scope!==d||d.open);
 try{await work(alive);}catch(err){
  if(!alive())return;
  const alert=d.open&&d.querySelector('[role=alert]');
  if(alert){alert.hidden=false;alert.textContent=err.message;alert.scrollIntoView({block:'nearest'});}
  else{failure=err.message;render();}
 }finally{buttons.forEach(b=>b.disabled=false);scope?.removeAttribute('aria-busy');hBusy=false;}
}
function hFeedback(f){
 if(!f?.total)return '<p class="hNote">Chưa có mẫu nhận xét. Cần quan sát người dùng trước khi kết luận về điểm yếu.</p>';
 return `<p><b>${f.low}/${f.total} nhận xét ở mức 1–2 sao</b> · ${f.imported?'Tệp RSS Apple · ':''}${localized(f.at)}</p><div class="hChips">${[...f.topics,...(f.unknown?[['Chưa rõ',f.unknown]]:[])].map(([name,count])=>'<span>'+esc(name)+' · '+count+'</span>').join('')}</div><p class="hNote">Mô hình phân loại theo nội dung từng nhận xét. Mẫu gần nhất trong 30 ngày chỉ đại diện cho các nhận xét đã thu thập.</p>`;
}
function appleReviewImport(app){
 if(state.store!=='ios')return '';
 const url='https://itunes.apple.com/'+state.country.toLowerCase()+'/rss/customerreviews/page=1/id='+app.id+'/sortby=mostrecent/json';
 return `<details class="hImport"><summary>Nhập tệp nhận xét từ Apple</summary><p>Nếu nguồn trực tiếp chưa phản hồi, mở <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">RSS của ứng dụng</a> rồi lưu tệp JSON. Tệp cần đúng quốc gia, mã app và được cập nhật trong 48 giờ. Mẫu đã lưu dưới 12 giờ sẽ được dùng lại.</p><label>Chọn tệp JSON<input type="file" accept=".json,application/json" id="hUpload" data-id="${esc(app.id)}"></label></details>`;
}

async function hInspect(id,alive=()=>true){
 const e=await call('hunter-detail',hArg(id));
 if(!alive())return;
 hEvidence=e;
 const a=e.app,r=detail.hunt;
 const metrics=r.rules.map(([key,name,max,help])=>{
   const v=a.metrics[key];
   return `<div class="hMetric" title="${esc(help)}"><span>${name}</span><b>${v===null?'—':v} <small>/ ${max}</small></b></div>`;
 }).join('');
 const markets=e.markets.map(m=>'<span>'+esc(countryNames[m.country])+' #'+m.rank+'</span>').join('');
 const whom=a.publisher||a.id;
 const summary=`<div class="hOverview"><div class="hDial" style="--pct:${a.score}%"><b>${a.score}<small>/100</small></b></div><div><b>Điểm ưu tiên nghiên cứu</b><p>Có dữ liệu cho ${a.coverage}/100 trọng số.</p><small>${esc(whom)} · #${a.rank} · ${a.rating==null?'Thiếu điểm sao':number(a.rating.toFixed(2))+' ★'}${a.age==null?'':' · '+a.age+' ngày tuổi'}</small></div></div>`;
 const fb=hFeedback(a.feedback)+(a.feedback?.count>=3?'<p class="hAdvice">Đề xuất kiểm chứng chủ đề “'+esc(a.feedback.topic)+'” bằng cách quan sát một phiên sử dụng từ đầu đến cuối. Tách lỗi lặp lại khỏi sở thích cá nhân.</p>':'');
 const actions=`<div class="hChips">${r.chart.data_day===isoDay()?hAction(a.feedback?'Cập nhật mẫu':'Lấy nhận xét','review',id,'soft','RefreshCw'):''}${hAction('Xem nhận xét','reviews',id,'','MessageSquareText')}${hAction('Hồ sơ ứng dụng','profile',id,'','AppWindow')+button('Hồ sơ đối thủ','rv-open',id,'soft','ScanSearch')}</div>`;
 const peers=table(['App gần hạng','Hạng','Điểm sao'],e.peers.map(x=>[hAction(x.name,'inspect',x.id,'link'),'#'+x.rank,x.rating==null?'—':number(x.rating.toFixed(2))]));
 hDialog(a.name,summary+'<div class="hMetrics">'+metrics+'</div>'+`<div class="hFacts">Hôm qua ${delta(a.daily)} · 7 ngày ${delta(a.week)} · ${a.reach}/${a.measured} thị trường · ${a.publisherCount==null?'Chưa rõ số app cùng nhà phát hành':a.publisherCount+' app cùng nhà phát hành trong bảng'}</div>`+
 '<h3>Người dùng gặp vấn đề gì?</h3>'+fb+actions+appleReviewImport(a)+'<h3>Ứng dụng để đối chiếu</h3>'+peers+
 '<details><summary>Nguồn và thứ hạng theo quốc gia</summary><div class="hChips">'+markets+'</div><small class="evidenceId">'+esc(e.chart.source)+' · '+dayText(e.chart.data_day)+' · '+esc(e.chart.id)+'</small></details>'+
 '<div class="hFooter">'+hAction(watched(id)?'Bỏ theo dõi':'Theo dõi','follow',id,'','Bookmark')+hAction('Tạo đặc tả .md','draft',id,'blue','FileText')+'</div>');
}
function hForm(){
 const s=hDraft.settings;
 const tags=`<label>Hướng sản phẩm<select id="hKind" name="kind">${hDraft.alternatives.map(([key,name])=>`<option value="${key}" ${s.kind===key?'selected':''}>${esc(name)}</option>`).join('')}</select></label>`;
 const choices=`<p class="hNote">Dựa trên ${esc(hEvidence.app.name)}. Chọn một trong 7 mẫu để bắt đầu. Đổi mẫu sẽ thay nội dung gợi ý. Có thể chỉnh từng trường trước khi xuất.</p>`;
 hDialog('Soạn đặc tả sản phẩm',`<form id="hSpec">${choices}<div class="hCols">${tags}${field('Tên dự án','name',s.name,'text',90)}${field('Phụ trách','owner',s.owner)}${field('Nền tảng','platform',s.platform)}</div>${field('Khách hàng mục tiêu','audience',s.audience,'textarea')}${field('Giá trị cốt lõi','promise',s.promise,'textarea')}${field('Giả thuyết cần kiểm chứng','hypothesis',s.hypothesis,'textarea')}<div class="hCols">${field('Tiêu chí đạt','pass',s.pass,'textarea')}${field('Khi nào dừng hoặc sửa','stop',s.stop,'textarea')}</div><label>Tính năng bổ sung (tùy chọn)<textarea name="feature" maxlength="600">${esc(s.feature)}</textarea></label><div class="hFooter">${hAction('Phân tích','inspect',hEvidence.app.id,'','ArrowLeft')}<button class="btn blue">${icon('Eye')} Xem trước</button></div></form>`);
}
function hPreview(saved=false){
 const d=hDraft;
 const adjust=saved?'':hAction('Sửa','edit','','','Pencil')+hAction('Lưu phiên bản','freeze','','soft','Save');
 const task=d.settings?hAction('Tạo hồ sơ kiểm chứng','task','','link','FlaskConical'):'';
 hDialog(d.title||d.settings.name,`<div class="hPages"><small>${saved?'Đã lưu':'Xem trước'} · ${esc(d.id.slice(0,10))} · ${number(d.markdown.length)} ký tự</small>${task}</div><pre class="hMD" tabindex="0">${esc(d.markdown)}</pre><div class="hFooter">${adjust}${hAction('Tải .md','download','','blue','FileDown')}</div>`);
}
async function hDraftRequest(settings,preview,alive){
 const result=await call('blueprint',{...hArg(hEvidence.app.id),settings},true);
 if(!alive())return;
 hDraft=result;
 if(preview)hPreview();else hForm();
}
async function hRefresh(id,alive){
 const report=await call('hunter');if(!alive())return;
 detail.hunt=report;failure='';render();await hInspect(id,alive);
}
function hListUpdate(){
 huntUI.page=0;const rows=$('#hRows');if(rows)rows.innerHTML=hLocal();
}
document.addEventListener('input',e=>{
 if(e.target.id==='hTerm'){huntUI.term=e.target.value;hListUpdate();}
});
document.addEventListener('change',e=>{
 const el=e.target,field=el.dataset.field;
 if(field?.startsWith('h-')){huntUI[field.slice(2)]=el.value;hListUpdate();}
 if(el.id==='hKind'){
  const old=hDraft.settings.kind;
  hWork(async alive=>{try{await hDraftRequest({kind:el.value},false,alive);}catch(err){el.value=old;throw err;}});
 }
 if(el.id==='hUpload'&&el.files[0]){
  const appId=el.dataset.id,file=el.files[0];el.value='';
  hWork(async alive=>{
   if(file.size>1400000)throw Error('Tệp quá lớn. Dùng trang đầu RSS Apple.');
   let feed;try{feed=JSON.parse(await file.text()).feed;}catch{throw Error('Không đọc được tệp JSON.');}
   if(!alive())return;
   const chartId=data.rows.some(a=>a.id===appId)?data.chart.id:null;
   const result=await call('review-feed',{appId,chartId,feed},true);
   if(!alive())return;
   if(state.page==='hunter')await hRefresh(appId,alive);else await load();
   toast('Mẫu hiện tại có '+result.scan.rows.length+' nhận xét.');
  });
 }
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='hSpec')return;
 e.preventDefault();const settings=Object.fromEntries(new FormData(e.target));
 hWork(alive=>hDraftRequest(settings,true,alive));
});
document.addEventListener('click',e=>{
 const target=e.target.closest('[data-act^="h-"]');if(!target||hBusy||pending)return;
 const {act,arg}=target.dataset,d=$('#dialog');
 if(act==='h-from-app'){hJump=arg;navigate({page:'hunter',app:''});return;}
 if(act==='h-tab'){huntUI.tab=arg;render();return;}
 if(act==='h-reset'){huntUI=hunterFilters();render();return;}
 if(act==='h-next'||act==='h-prev'){huntUI.page+=act==='h-next'?1:-1;$('#hRows').innerHTML=hLocal();$('.hBox').scrollIntoView({block:'start'});return;}
 if(act==='h-market'){const [country,id]=arg.split('|');hJump=id;navigate({country,app:'',day:detail.hunt.chart.data_day});return;}
 if(act==='h-rules'){
  hDialog('Cách tính điểm ưu tiên','<p>Điểm được cộng trực tiếp trên thang 100. Phần thiếu để trống, không quy đổi lên 100. Độ phủ dữ liệu là tổng trọng số đo được. Đây là công cụ xếp thứ tự nghiên cứu.</p>'+detail.hunt.rules.map(([,label,cap,text])=>'<h3>'+esc(label)+' · '+cap+' điểm</h3><p>'+esc(text)+'</p>').join('')+'<p class="hNote">'+esc(detail.hunt.version)+' · Chỉ dùng mẫu nhận xét gần nhất trong 30 ngày. Dữ liệu chấm điểm có thể tăng khi bổ sung mẫu. Ngưỡng lọc chỉ áp dụng cho app có dữ liệu tương ứng.</p>');
  return;
 }
 if(act==='h-reviews'||act==='h-profile'){d.close();navigate({page:act==='h-profile'?'apps':'reviews',app:arg});return;}
 if(act==='h-edit'){hForm();return;}
 if(act==='h-task'){
  const s=hDraft.settings;
  d.close();taskForm(hEvidence.app.id,null,{title:s.name,hypothesis:s.hypothesis,measure:s.pass,stop_rule:s.stop,owner:s.owner});return;
 }
 if(act==='h-download'){
   const blob=new Blob([hDraft.markdown],{type:'text/markdown;charset=utf-8'});
   const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=hDraft.filename;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),4000);return;
 }
 hWork(async alive=>{
  if(act==='h-inspect')return hInspect(arg,alive);
  if(act==='h-review'){await call('reviews',hArg(arg),true);if(alive())await hRefresh(arg,alive);}
  if(act==='h-follow'){
   const enabled=!watched(arg);
   await call('watch',{...hArg(arg),enabled},true);if(!alive())return;
   const latest=await call('market');if(!alive())return;
   data.watches=latest.watches;target.innerHTML=icon('Bookmark')+(enabled?'Bỏ theo dõi':'Theo dõi');return;
  }
  if(act==='h-batch'){
   const prev=target.textContent;target.textContent='Đang lấy mẫu…';
   try{
    const res=await call('review-candidates',{limit:3,day:detail.hunt.chart.data_day},true);
    if(!alive())return;
    const report=await call('hunter');if(!alive())return;
    detail.hunt=report;failure='';render();
    const fail=res.outcomes.find(x=>!x.ok);
    const counts=res.outcomes.filter(x=>x.ok&&x.total).length;
    hDialog('Kết quả lấy nhận xét','<p>Đã tìm thấy mẫu cho '+counts+'/'+res.attempted+' app có điểm cao nhất chưa được lấy mẫu trong 7 ngày.</p>'+
     (res.attempted?table(['Ứng dụng','Kết quả'],res.outcomes.map(x=>[hAction(report.items.find(a=>a.id===x.id)?.name||x.id,'inspect',x.id,'link'),x.ok?x.total+' nhận xét':esc(x.reason)])):msg('Không còn ứng dụng cần lấy mẫu.'))+
     (fail&&state.store==='ios'?'<p>Chọn tên ứng dụng để nhập tệp nhận xét từ Apple.</p>':''));
   }finally{target.textContent=prev;}
  }
  if(act==='h-draft')return hDraftRequest({},false,alive);
  if(act==='h-freeze'){
    const saved=await call('freeze',{...hArg(hEvidence.app.id),settings:hDraft.settings,previewId:hDraft.id},true);
    if(!alive())return;
    hDraft=saved;hPreview(true);
    const result=await call('project-specs');if(alive()){detail.specs=result.items;render();}return;
  }
  if(act==='h-saved'){
    const item=await call('project-specs',{specId:arg});
    if(alive()){hDraft=item;hPreview(true);}
  }
 });
});

