// Wizard state is scoped to the current market, date and selected niche.
let bd={},bdOpenArchive=false;
const bdBtn=(label,act,arg='',cls='',symbol='')=>button(label,'bd-'+act,arg,cls,symbol);
const bdCatalog=()=>detail.catalog;
const bdCards=()=>[...bdCatalog().candidates,...bdCatalog().extras].filter(x=>bd.refs.includes(x.ref));
function startBuilder(c,saved){
 bd={step:saved?3:bdOpenArchive?4:1,refs:c.missingNiche?[]:(saved?.refs?.slice()||c.candidates.slice(0,6).map(x=>x.ref)),
  config:structuredClone(saved?.config||c.defaults||{}),bundle:saved,file:0,notice:'',historic:!!saved};
 if(!saved&&state.app&&c.topic){
  const priority=c.candidates.find(x=>x.id===state.app&&x.store===state.store);
  if(priority)bd.refs=[priority.ref,...bd.refs.filter(ref=>ref!==priority.ref)].slice(0,6);
 }
 bdOpenArchive=false;
}
function builderHeader(dates){
 const c=bdCatalog();
 return `<div class="liveHead"><div><h1>AI App Builder</h1><span class="statusMsg">${countryNames[state.country]} · ${c?'Dữ liệu ngày '+dayText(c.day):'Đang đọc dữ liệu'} · App Store và Google Play</span></div><div class="filters">${select('country','Quốc gia',Object.entries(countryNames),state.country)}${select('day','Ngày dữ liệu',dates,state.day)}${c?bdBtn('Đã lưu · '+detail.archive.length,'step','4','soft','Archive'):''}</div></div>`;
}
function bdLine(text,value){
 return '<div class="bdLine"><span>'+esc(text)+'</span><b>'+esc(value)+'</b></div>';
}
function bdStage(){
 return '<div class="bdStage">'+[['1','Đối thủ'],['2','Sản phẩm'],['3','Bộ đặc tả']].map(([k,label])=>{
  const complete=bd.step>Number(k)&&bd.step<4;
  return `<button type="button" data-act="bd-step" data-arg="${k}" aria-current="${bd.step===+k?'step':'false'}" class="${complete?'bdDone':''}"><span>${complete?icon('Check',16):k}</span>${label}</button>`;
 }).join('')+'</div>';
}
function bdSummary(){
 const c=bdCatalog(),selected=bdCards();
 const complete=selected.filter(a=>a.listing);
 const feedback=selected.filter(a=>a.feedback?.total);
 const known=feedback.filter(a=>a.feedback.total>=10&&a.feedback.count>=3);
 const messages=known.map(a=>`<div class="bdHint"><b>${esc(a.feedback.topic)} · ${a.feedback.count}/${a.feedback.total}</b><small>${esc(a.name)} · ${storeNames[a.store]}</small></div>`).join('');
 return `<div class="box bdSummary"><div class="bdMiniTitle">${icon('BrainCircuit',18)} Tổng hợp lựa chọn</div><div class="bdScore"><b>${selected.length}</b> / 8 hồ sơ</div>
 ${bdLine('Có thông tin cửa hàng',complete.length+'/'+selected.length)}
 ${bdLine('Có mẫu nhận xét',feedback.length+'/'+selected.length)}
 ${bdLine('Có hạng từ khóa',selected.filter(a=>a.keyword?.rank).length+'/'+selected.length)}
 <h3>Vấn đề cần kiểm chứng</h3>${messages||'<p>Chưa đủ phản hồi thấp sao cùng chủ đề để kết luận.</p>'}
 <p class="bdMeta">Chủ đề do mô hình phân loại từ nhận xét 1–2 sao trên toàn mẫu. Một thương hiệu có thể có mặt ở cả hai kho.</p>
 ${bd.step===1?bdBtn('Định hình sản phẩm','step','2','blue wide','SlidersHorizontal'):'<div class="bdFocus">'+esc(c.platforms[bd.config.platform])+' · '+esc(c.models[bd.config.model])+'</div>'}
 </div>`;
}
function bdRefRow(a){
 const f=a.feedback,p=a.listing,k=a.keyword;
 const evidence=p?[p.price,p.iap?'Mua trong app':'',p.ads?'Quảng cáo':'',p.mention?'Nhắc thuê bao':''].filter(Boolean):[];
 const points=[p?'Bản '+(p.version||'chưa rõ'):'Thiếu hồ sơ',p?p.shots+' ảnh':'',f?f.total+' nhận xét':'',k?.rank?'#'+k.rank+' cho “'+k.term+'”':''].filter(Boolean);
 return `<label class="bdRef ${bd.refs.includes(a.ref)?'bdChecked':''}">
 <input type="checkbox" data-bd-ref="${esc(a.ref)}" ${bd.refs.includes(a.ref)?'checked':''} aria-label="Chọn ${esc(a.name)} trên ${storeNames[a.store]}">
 ${nLogo(a)}<span class="bdDesc"><b>${esc(a.name)}</b><small>${esc(storeNames[a.store])} · ${esc(a.publisher||a.id)}</small>
 <small>${esc(points.join(' · '))}</small>${evidence.length?'<span class="bdTerms">'+esc(evidence.join(' · '))+'</span>':''}
 ${a.other?'<em>Ngoài ngách · '+esc(a.other)+'</em>':''}</span>
 <span class="bdRank"><b>#${a.rank}</b>Hạng</span></label>`;
}
function bdSelect(){
 const c=bdCatalog();
 const extra=c.extras.filter(x=>!bd.refs.includes(x.ref));
 const add=extra.length?select('bd-add','Thêm ứng dụng cùng bảng',[['','Thêm app cùng bảng…'],...extra.map(x=>[x.ref,storeNames[x.store]+' · #'+x.rank+' · '+x.name])],''):'';
 const current=c.day===isoDay();
 return `<div class="bdLayout"><section class="box bdLeft">
 ${c.missingNiche?'<p role="status">Ngách vừa mở thiếu dữ liệu ở ngày này. Chọn lại ngách và hồ sơ bên dưới hoặc đổi ngày.</p>':''}
 <div class="bdBar"><h2>Chọn ngách thị trường</h2>${select('bd-niche','Ngách thị trường',c.topics.map(x=>[x.key,x.label+' · '+x.count+' hồ sơ']),c.key)}</div>
 <div class="bdHero"><div><span>${icon(c.topic.category==='games'?'Gamepad2':'Lightbulb',16)} Gợi ý từ ngách</span><h3>${esc(c.topic.name)}</h3><p>${esc(c.topic.promise)}</p></div><div class="bdWeight"><b>${c.topic.score}</b><small>/100</small></div></div>
 <div class="bdBar"><h3>Chọn 2–8 hồ sơ</h3><div class="bdCluster">${bdBtn('Chọn nhanh','default','','link')}${bdBtn('Bỏ chọn','clear','','link')}</div></div>
 <div class="bdRefs">${c.candidates.map(bdRefRow).join('')}${c.extras.filter(x=>bd.refs.includes(x.ref)).map(bdRefRow).join('')}</div>
 <div class="bdBar">${add}${current?bdBtn('Lấy hồ sơ còn thiếu','fill','','soft','RefreshCw'):''}</div>
 <p class="bdMeta">Điểm thể hiện mức ưu tiên nghiên cứu của ngách. Chọn ứng dụng có cùng tác vụ để đối chiếu. Các trường chưa có dữ liệu được giữ trống.</p>
 <p class="bdMessage" role="status" id="bdNotice">${esc(bd.notice)}</p></section>${bdSummary()}</div>`;
}
function bdInput(key,label,span=false,long=false,max=420){
 const v=bd.config[key]??'';
 const value=long?`<textarea rows="3" name="${key}" maxlength="${max}" ${key==='extra'?'':'required'}>${esc(v)}</textarea>`:`<input type="text" name="${key}" value="${esc(v)}" required maxlength="${max}">`;
 return `<label class="bdField ${span?'bdFull':''}">${label}${value}</label>`;
}
function bdMoney(){
 const v=bd.config;
 if(v.model==='free')return 'Chỉ đo khả năng hoàn thành và quay lại. Chưa thử thu phí.';
 if(!(v.price&&v.volume))return 'Tùy chọn · Chỉ nhập khi có giả định về cả giá lẫn số đơn vị bán trong một tháng.';
 return 'Kịch bản giả định · '+number(v.price)+' ₫ × '+number(v.volume)+' = '+number(v.price*v.volume)+' ₫ gộp/tháng, trước chi phí.';
}
function bdPlan(){
 const c=bdCatalog(),v=bd.config;
 const fieldSelect=(key,label,items)=>'<div class="bdField"><b>'+label+'</b>'+select('bd-'+key,label,Object.entries(items),v[key])+'</div>';
 return `<div class="bdLayout"><form class="box bdLeft" id="bdForm"><div class="bdBar"><h2>Phạm vi sản phẩm</h2>${bdBtn('Khôi phục gợi ý','reset','','link','RotateCcw')}</div>
 <div class="bdFields">
 ${bdInput('name','Tên sản phẩm',false,false,90)}${bdInput('owner','Phụ trách',false,false,100)}
 ${bdInput('audience','Khách hàng mục tiêu',true,true)}${bdInput('promise','Lợi ích chính',true,true,480)}
 ${fieldSelect('platform','Nền tảng',c.platforms)}${fieldSelect('focus','Ưu tiên khác biệt',{auto:'Tự chọn từ bằng chứng',speed:'Tốc độ thao tác',clarity:'Rõ ràng, dễ sửa',value:'Thấy giá trị trước'})}
 ${bdInput('goal','Mục tiêu của ít nhất 7/10 người thử',true,false,320)}</div>
 <h3>Tính năng bổ sung</h3>
 <p class="bdMeta">Đã có luồng dùng thử, tác vụ chính, kết quả, lịch sử và thiết lập quyền riêng tư.</p>
 <div class="bdFlags">${Object.entries(c.flags).map(([key,name])=>`<label><input name="feature" value="${key}" type="checkbox" ${v.options.includes(key)?'checked':''}>${esc(name)}</label>`).join('')}</div>
 ${bdInput('extra','Yêu cầu riêng (tùy chọn)',true,true)}
 <h3>Phương án kiếm tiền</h3>
 ${fieldSelect('model','Mô hình',c.models)}
 <div class="bdFields" id="bdPrice" ${v.model==='free'?'hidden':''}><label class="bdField">Giá giả định (VND)<input name="price" type="number" min="0" max="1000000000" step="1" value="${v.price||''}"></label><label class="bdField">Số đơn vị bán mỗi tháng<input name="volume" type="number" min="0" max="1000000" step="1" value="${v.volume||''}"></label></div>
 <p class="bdAssumption" id="bdMoney">${esc(bdMoney())}</p>
 <div class="bdBar">${bdBtn('Chọn lại đối thủ','step','1','','Users')}<button type="submit" class="btn blue">${icon('WandSparkles')} Tạo bộ đặc tả</button></div></form>${bdSummary()}</div>`;
}
function bdFileContent(){
 const file=bd.bundle.files[bd.file];
 if(file.name.endsWith('.html'))return '<iframe class="bdProto" title="Mô phỏng luồng sản phẩm" sandbox="allow-scripts" srcdoc="'+esc(file.content)+'"></iframe>';
 return '<pre class="bdText" tabindex="0">'+esc(file.content)+'</pre>';
}
function bdBundle(){
 const p=bd.bundle,a=p.analysis;
 const actions=button('Tính hiệu quả','bi-open',p.key,'soft','ChartNoAxesCombined')+bdBtn('Chỉnh sửa','step','2','','Pencil')+(p.created?'':bdBtn('Lưu phiên bản','save','','soft','Save'))+bdBtn('Tải ZIP','zip','','blue','Download');
 const stats=[[p.refs.length,'Hồ sơ'],[p.metrics.screens,'Màn hình'],[p.metrics.tasks,'Đầu việc'],[p.metrics.tests,'Ca kiểm thử'],[p.files.length,'Tệp']];
 const insights=a.facts.map(x=>`<article><b>${x.ref} · ${esc(x.name)} · ${storeNames[x.store]}</b><p>${esc(x.strengths.join(' '))}</p><p>${esc(x.example||'')} ${esc(x.question)}</p></article>`).join('');
 const files=p.files.map((f,j)=>bdBtn(f.title,'file',String(j),bd.file===j?'soft':'',f.name.endsWith('html')?'Play':'FileText')).join('');
 return `<section class="box bdResult"><div class="bdBar"><div><h2>${esc(p.config.name)}</h2><small>${p.created?'Đã lưu · '+localized(p.created):'Bản xem trước'} · ${esc(p.id.slice(0,10))}</small></div><div class="bdCluster">${actions}</div></div>
 <div class="bdStats">${stats.map(([count,label])=>'<div><b>'+count+'</b><small>'+label+'</small></div>').join('')}</div>
 <div class="bdHero"><div><span>${icon('Lightbulb',16)} Hướng khác biệt đề xuất</span><h3>${esc(a.label)}</h3><p>${esc(a.why)} ${esc(a.move)}</p></div>${bdBtn('Thử bản mẫu','demo','','','Play')}</div>
 <details class="bdResearch"><summary>So sánh ${p.refs.length} hồ sơ và xem căn cứ</summary>${insights}</details></section>
 <div class="bdFiles"><div class="box bdNavFiles">${files}</div><div class="box bdFileView"><div class="bdBar"><h3>${esc(p.files[bd.file].name)}</h3>${bdBtn('Tải tệp','download','','link','FileDown')}</div>${bdFileContent()}</div></div>`;
}
function bdArchive(){
 const c=bdCatalog();
 return panel('Bộ đặc tả đã lưu · '+countryNames[c.country],detail.archive.length?table(['Tên dự án','Ngày dữ liệu','Phiên bản','Lưu lúc',''],detail.archive.map(x=>[
  '<b>'+esc(x.name)+'</b>',dayText(x.data_day),esc(x.id.slice(0,10)),localized(x.created_at),bdBtn('Mở bản lưu','restore',x.id,'soft','FolderOpen')
 ])):msg('Sau khi tạo bộ đặc tả, chọn Lưu phiên bản để mở lại tại đây.'),bdBtn('Quay lại','step',bd.bundle?'3':'1','','Undo2'));
}
function builderView(){
 const c=bdCatalog();if(!c)return msg('Đang nạp dữ liệu…');
 if(bd.step===4)return bdArchive();
 if(!c.topic&&!bd.bundle)return panel('Chưa có ngách phù hợp',msg('Chọn ngày hoặc quốc gia có dữ liệu bảng miễn phí.')+button('Xem ngách','page','niches','soft'));
 return bdStage()+(bd.step===1?bdSelect():bd.step===2?bdPlan():bdBundle());
}

function bdValidateRefs(){
 const group=bdCards();
 if(group.length<2||group.length>8){toast('Chọn từ 2 đến 8 hồ sơ để so sánh.');return false;}
 if(group.every(x=>x.other)){toast('Cần ít nhất một hồ sơ thuộc ngách chính.');return false;}
 return true;
}
function bdParams(){
 const c=bdCatalog();
 return {key:c.key,day:c.day,briefId:c.briefId,refs:[...bd.refs],config:structuredClone(bd.config)};
}
function bdReadForm(){
 const form=$('#bdForm');if(!form)return;
 const fd=new FormData(form);
 for(const k of ['name','owner','audience','promise','goal','extra'])bd.config[k]=fd.get(k);
 for(const k of ['price','volume'])bd.config[k]=bd.config.model==='free'?0:Number(fd.get(k)||0);
 bd.config.options=fd.getAll('feature');
 bd.bundle=null;
}
function bdGo(step){
 if(step===2&&!bdValidateRefs())return;
 if(step===3&&!bd.bundle){if($('#bdForm'))$('#bdForm').requestSubmit();else if(bdValidateRefs())bdGo(2);return;}
 if(bd.step===2&&step!==3)bdReadForm();
 bd.step=step;render();window.scrollTo(0,0);
}
function bdBuild(){
 if(!bdValidateRefs())return;
 bdReadForm();
 const params=bdParams();
 if((params.config.price>0)!==(params.config.volume>0)){toast('Điền cả giá và số đơn vị hoặc bỏ trống cả hai.');return;}
 hWork(async alive=>{
   const form=$('#bdForm');
   if(form)form.querySelectorAll('input,textarea,select').forEach(x=>x.disabled=true);
   try{
    const pack=await call('builder-preview',params,true);
    if(!alive())return;
    bd.bundle=pack;bd.config=structuredClone(pack.config);bd.file=0;bd.historic=false;bdGo(3);
   }finally{if(form)form.querySelectorAll('input,textarea,select').forEach(x=>x.disabled=false);}
 });
}
function bdDownload(name,payload,mime){
 const a=document.createElement('a');
 const url=URL.createObjectURL(new Blob([payload],{type:mime}));a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
}
function bdChangeRefs(ref,add){
 if(add&&bd.refs.length>=8){toast('Mỗi dự án có tối đa 8 hồ sơ.');render();return;}
 bd.refs=add?[...new Set([...bd.refs,ref])]:bd.refs.filter(x=>x!==ref);
 bd.bundle=null;bd.notice='';render();
}
async function bdFill(alive){
 const selected=bdCards().filter(a=>!a.listing);
 if(!selected.length){toast('Không còn hồ sơ thiếu trong lựa chọn.');return;}
 let saved=0,skipped=[];
 const original=bdCatalog();
 for(let i=0;i<selected.length&&alive();i+=2){
  const notice=$('#bdNotice');if(notice)notice.textContent='Đang lấy hồ sơ '+(i+1)+' trong '+selected.length+'…';
  await Promise.all(selected.slice(i,i+2).map(async a=>{
   try{await call('rival-capture',{store:a.store,appId:a.id,day:original.day,category:original.topic.category},true);saved++;}
   catch(err){skipped.push(a.name+' · '+err.message);}
  }));
 }
 if(!alive())return;
 const next=await call('builder',{day:original.day,key:original.key,briefId:original.briefId});
 if(!alive())return;
 bd.bundle=null;detail.catalog=next;bd.notice='Đã lấy '+saved+'/'+selected.length+' hồ sơ. '+skipped.join(' / ');render();
}
document.addEventListener('input',e=>{
 if(e.target.closest('#bdForm')&&e.target.name&&!hBusy){
  bdReadForm();
  $('#bdMoney').textContent=bdMoney();
 }
});
document.addEventListener('change',e=>{
 const el=e.target,k=el.dataset.field;
 if(el.dataset.bdRef){if(hBusy){el.checked=!el.checked;return;}bdChangeRefs(el.dataset.bdRef,el.checked);return;}
 if(!k?.startsWith('bd-')||hBusy)return;
 const value=el.value;
 if(k==='bd-niche'){navigate({niche:value,day:bdCatalog().day,app:''});return;}
 if(k==='bd-add'){if(value)bdChangeRefs(value,true);return;}
 if(['bd-platform','bd-model','bd-focus'].includes(k)){
  bdReadForm();bd.config[k.slice(3)]=value;
  if(k==='bd-model'&&value==='free'){bd.config.price=0;bd.config.volume=0;}
  render();
 }
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='bdForm')return;
 e.preventDefault();bdBuild();
});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act^="bd-"]');if(!el||pending||hBusy)return;
 const act=el.dataset.act.slice(3),arg=el.dataset.arg;
 if(act==='archive-open'){bdOpenArchive=true;navigate({page:'builder',app:'',day:''});return;}
 if(act==='start'){
  const date=detail.niches?.day||detail.rival?.date||state.day;
  navigate({page:'builder',niche:arg,app:'',day:date,category:'all',collection:'top_free'});return;
 }
 if(!bdCatalog())return;
 if(act==='step'){bdGo(+arg);return;}
 if(act==='clear'||act==='default'){
  bd.refs=act==='clear'?[]:bdCatalog().candidates.slice(0,6).map(x=>x.ref);bd.bundle=null;bd.notice='';render();return;
 }
 if(act==='reset'){bd.config=structuredClone(bdCatalog().defaults);bd.bundle=null;render();return;}
 if(act==='file'||act==='demo'){
  bd.file=act==='demo'?bd.bundle.files.findIndex(f=>f.name.endsWith('.html')):+arg;
  render();$('.bdFileView').scrollIntoView({block:'start'});return;
 }
 if(act==='zip'){
  const p=bd.bundle;
  bdDownload('TAKI_'+p.key+'_'+p.day+'_'+p.id.slice(0,8)+'.zip',createBuildZip(p.files),'application/zip');return;
 }
 if(act==='download'){
  const f=bd.bundle.files[bd.file];
  bdDownload(f.name,f.content,({'html':'text/html','json':'application/json','csv':'text/csv','md':'text/markdown'})[f.name.split('.').pop()]||'text/plain');return;
 }
 if(act==='restore'){
  const item=detail.archive.find(x=>x.id===arg);
  navigate({page:'builder',app:'',day:item.data_day,niche:item.niche,pack:item.id});return;
 }
 if(act==='fill'){hWork(bdFill);return;}
 if(act==='save')hWork(async alive=>{
  const p=bd.bundle;
  const saved=await call('builder-save',{...bdParams(),previewId:p.id},true);
  if(!alive())return;
  bd.bundle=saved;
  const archive=await call('builder-history');if(!alive())return;
  detail.archive=archive.items;failure='';
  const hash=new URLSearchParams(location.hash.slice(1));hash.set('b',saved.id);hash.set('n',saved.key);hash.set('d',saved.day);history.replaceState(null,'','#'+hash);
  render();toast('Đã lưu phiên bản '+saved.id.slice(0,10)+'.');
 });
});

