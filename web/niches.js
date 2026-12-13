// Country view. Always compare the same free charts, regardless of the last single-store view.
let nState={},nSpec=null;
const nBtn=(label,act,arg='',cls='',ic='')=>button(label,'n-'+act,arg,cls,ic);
const nReport=()=>detail.niches;
const nItem=key=>nReport().items.find(i=>i.key===(key||nState.key));
const nBody=key=>({key,day:nReport().day,briefId:nReport().id});
const nScope=(a,r)=>({app:a.id,store:a.store,collection:'top_free',country:r.country,category:a.category,day:r.day});
const nBest=shop=>shop.best?'#'+shop.best:shop.depth?'—':'Thiếu bảng';
function nicheHeader(dates){
 const r=nReport();
 return `<div class="liveHead"><div><h1>Ngách & ý tưởng</h1><span class="statusMsg">${countryNames[state.country]} · App Store và Google Play · Miễn phí ${r?'· '+dayText(r.day):''}</span></div><div class="filters">${select('country','Quốc gia',Object.entries(countryNames),state.country)}${select('day','Ngày dữ liệu',dates,state.day)}${r?.picks.length?nBtn('Tải bản tin','report','','blue','FileDown'):''}</div></div>`;
}
function nChoices(r){
 const q=norm(nState.q);
 return r.items.filter(i=>(
  nState.view==='all'||(nState.view==='rare'?i.rare&&!i.crowded:nState.view==='checked'?i.supported:r.picks.includes(i.key))
 )&&(nState.category==='any'||i.category===nState.category)&&(!q||norm([i.label,i.name,i.term,...i.apps.map(a=>a.name)].join(' ')).includes(q)));
}
function nLogo(a){
 return `<span class="nIcon">${a.image?'<img referrerpolicy="no-referrer" alt="" loading="lazy" src="'+esc(a.image)+'">':esc(a.name.slice(0,1))}</span>`;
}
function nRankCard(i,r){
 const first=i.apps[0],pos=r.picks.indexOf(i.key),old=r.previous?.indexOf(i.key);
 const change=old!=null&&pos>=0?old<0?'<em>Mới trong 10</em>':old===pos?'':delta(old-pos):'';
 return `<button type="button" class="nChoice" data-act="n-select" data-arg="${i.key}" aria-pressed="${i.key===nState.key}">
   ${nLogo(first)}<span class="nChoiceText"><b>${esc(i.label)}</b><small>${esc(i.name)}</small></span>
   <span class="nPriority"><b>${i.score}</b>${change||'<small>điểm</small>'}</span></button>`;
}
function nicheView(){
 const r=nReport();if(!r)return msg('Đang đọc bản tin…');
 if(!r.positions)return panel('Chưa có bảng miễn phí',msg('Chọn quốc gia hoặc ngày đã có bảng xếp hạng.')+button('Mở bảng xếp hạng','page','charts','soft','Trophy'));
 if(nState.scope!==[r.day,r.country].join('/'))nState={scope:[r.day,r.country].join('/'),view:r.picks.length?'picks':'all',category:'any',key:r.picks[0]||r.items[0]?.key,q:'',notice:''};
 const rare=r.items.filter(i=>i.rare&&!i.crowded).length;
 const summary=[
  [r.picks.length+' / 10','Ý tưởng ưu tiên','Cùng xuất hiện trên hai kho','Lightbulb'],
  [rare,'Ngách ít app','Theo số tên khớp trong Top 100','ScanSearch'],
  [r.items.length+' / '+r.catalog,'Nhóm có dữ liệu',number(r.counted)+' vị trí khớp từ điển','Layers'],
  [number(r.positions),'Vị trí đã đọc',r.charts.length+' bảng · tối đa 100 mỗi bảng','Table2']
 ];
 const cards='<div class="hCards nCards">'+summary.map(([val,label,hint,ic])=>`<div><span>${icon(ic)} ${label}</span><b>${val}</b><small>${hint}</small></div>`).join('')+'</div>';
 const viewBtns=[['picks','Top '+r.picks.length],['rare','Ít app'],['checked','Đã đối chiếu hai mẫu'],['all','Tất cả ngách']];
 const toolbar=`<div class="nControls"><div class="hTabs">${viewBtns.map(([k,t])=>nBtn(t,'view',k,nState.view===k?'selected':'')).join('')}</div><div class="nBtns">${nBtn('Phương pháp','help','','link','CircleHelp')}${nBtn(r.id?'Tính lại':'Lưu bản tin','refresh','','','RefreshCw')}</div></div>`;
 const dateNote=(r.day!==isoDay()&&!state.day?'Đây là bảng gần nhất đã lưu. ':'')+(r.id?'Đã lưu lúc '+localized(r.saved):'Đang xem kết quả tính từ bảng đã lưu')+' · '+(r.previous?'Đối chiếu với danh sách hôm trước.':'Chưa có danh sách hôm trước cùng phạm vi để so sánh.');
 const scopeNote=r.charts.length<4?' Hiện có '+r.charts.map(c=>storeNames[c.store]+' '+categoryMap[c.category][0]).join(', ')+'.':'';
 return cards+toolbar+`<div class="nGrid"><section class="box nSide"><div class="nFilters"><label class="hSearch">${icon('Search')}<input id="nQuery" aria-label="Tìm ngách" type="search" value="${esc(nState.q)}" placeholder="Ngách, ý tưởng, app…"></label>${select('n-category','Phạm vi ý tưởng',[['any','Tất cả'],['all','Tổng hợp'],['games','Trò chơi']],nState.category)}</div><div id="nList">${nList()}</div></section><section class="box nMain" id="nMain">${nDetail()}</section></div><small class="nDate">${esc(dateNote+scopeNote)}</small>`;
}
function nList(){
 const r=nReport(),items=nChoices(r);
 if(!items.some(i=>i.key===nState.key))nState.key=items[0]?.key||'';
 return items.map(i=>nRankCard(i,r)).join('')||(msg(nState.view==='checked'?'Chưa đủ hai mẫu tìm kiếm có ít tên khớp.':'Không có kết quả cho bộ lọc này.')+nBtn('Xem tất cả','reset','','link'));
}
function nMiniSize(i,r){
 const volumes=r.volumes.filter(v=>v.topic===i.key);
 return `<div class="nSize">${icon('ChartNoAxesCombined',22)}<div><b>Quy mô ngách · 30 ngày</b><p>${volumes.length?volumes.map(v=>esc(storeNames[v.store])+' · '+number(v.lower)+' – '+number(v.upper)+' lượt cài mới ước tính').join('<br>'):'Chưa có mẫu lượt cài và tỷ trọng độc lập.'}</p></div>${nBtn(volumes.length?'Xem kịch bản':'Ước tính','size',i.key,'soft')}</div>`;
}
function nDetail(){
 const r=nReport(),i=nItem();if(!i)return msg('Chọn ngách có dữ liệu để xem giả thuyết và ứng dụng tham chiếu.');
 const p=r.picks.indexOf(i.key),f=i.pain,Key=i.key;
 const tag='nTag '+(i.crowded?'amber':i.rare?'mint':'');
 const shops=i.shops.map(s=>`<div><span>${storeNames[s.store]}</span><b>${nBest(s)}</b><small>${s.depth?(s.entries+' app / '+s.depth+' hạng'):'Chưa có dữ liệu'}</small></div>`).join('');
 const feedback=f?`<div class="nFeedback"><b>${icon('MessagesSquare',16)} ${esc(f.topic)} · ${f.count}/${f.total} nhận xét</b><p>${esc(f.name)} có ${f.low} nhận xét 1–2 sao. Mô hình xếp ${f.count} vào chủ đề này và để ${f.unknown} nhận xét chưa phân loại.</p></div>`:'';
 const factorNames={visibility:'Vị trí',stores:'Hai kho',space:'Ít tên khớp',spread:'Độ phủ',pain:'Phàn nàn',growth:'Đà tăng'};
 const points=Object.entries(i.factors).map(([k,n])=>'<span>'+factorNames[k]+' <b>'+(n==null?'—':'+'+n)+'</b></span>').join('');
 const sources=i.apps.map(a=>`<div class="nApp">${nLogo(a)}<div><b>${esc(a.name)}</b><small>${esc(storeNames[a.store])} · #${a.rank} · Khớp “${esc(a.matched)}”</small></div>${nBtn('Phân tích','inspect',i.key+'|'+a.store+'|'+a.id,'link')}</div>`).join('');
 const searches=r.keywords.filter(s=>s.key===i.key);
 const verification=Object.keys(storeNames).map(store=>{
  const s=searches.find(x=>x.store===store);
  return `<div><b>${storeNames[store]}</b> ${s?`${s.count}/${s.depth} tên khớp · ${localized(s.at)} <small>${s.matched.map(x=>esc(x.name)).join(' · ')||'Chưa khớp tên nào'}</small>`:'Chưa có mẫu trong 7 ngày'}</div>`;
 }).join('');
 const details=`<div class="nEvidence"><div class="nLine"><h3>Đối thủ trong bảng</h3><span>${i.apps.length} vị trí</span></div>${sources}
 <h3>Đối chiếu từ khóa “${esc(i.term)}”</h3><p>Lấy tối đa 20 kết quả đầu trên mỗi kho. Tên chỉ là dấu hiệu nhận diện, cần mở từng sản phẩm để so tính năng.</p><div class="nChecks">${verification}</div>
 ${r.day===isoDay()?nBtn('Kiểm tra cả hai kho','probe',Key,'soft','Search'):''}${nState.notice?'<p role="status">'+esc(nState.notice)+'</p>':''}</div>`;
 return `<div class="nLine"><div class="nEyebrow">${icon(i.category==='games'?'Gamepad2':'AppWindow',17)} ${esc(i.label)} ${p>=0?' · #'+(p+1)+' ưu tiên':''}</div><span class="${tag}">${esc(i.competition)}</span></div>
 <div class="nTitle"><div><h2>${esc(i.name)}</h2><p>${esc(i.promise)}</p></div><button type="button" class="hDial" data-act="n-help" aria-label="Cách chấm điểm" style="--pct:${i.score}%"><b>${i.score}<small>/100</small></b></button></div>
 <div class="nNumbers">${shops}<div><span>Độ phủ</span><b>${i.places.length} / ${i.markets}</b><small>Thị trường có mã khớp</small></div></div>
 <details class="nMore"><summary>Có dữ liệu cho ${i.coverage}/100 trọng số</summary><div class="hChips">${points}</div><p>${i.places.map(c=>esc(countryNames[c])).join(' · ')}</p></details>
 ${feedback}
 <h3>Thử với ai?</h3><p>${esc(i.audience)}.</p>
 <h3>Phiên bản thử nghiệm</h3><ol class="nSteps">${[i.input,i.action,i.outcome].map(a=>'<li>'+esc(a)+'</li>').join('')}</ol>
 <p><b>Tiêu chí đề xuất</b> · Ít nhất 7/10 người thử có thể ${esc(i.goal)}.</p>
 <p>${esc(i.price)}</p><div class="nActions">${button('Dựng sản phẩm','bd-start',Key,'blue','WandSparkles')}${nBtn('Xem đặc tả .md','preview',Key,'','FileText')}${nBtn('Kiểm tra đối thủ','competitors',Key,'','ScanSearch')}</div>
 ${nMiniSize(i,r)}<details id="nEvidence" class="nMore"><summary>Ứng dụng tham chiếu và từ khóa · ${i.apps.length}</summary>${details}</details>`;
}
function nHelp(){
 const r=nReport();
 hDialog('Cách chọn ý tưởng',`<p>Mỗi ngày quét hai bảng miễn phí Tổng hợp và Trò chơi. Mỗi kho được lấy tối đa 100 vị trí trên mỗi bảng. Một mã có thể xuất hiện trong hai bảng. Dùng từ điển tiếng Việt, tiếng Anh và tên sản phẩm để gắn một nhóm cho mỗi vị trí, ưu tiên cụm khớp đầu tiên. Các thị trường dùng ngôn ngữ khác có thể bị thiếu nhiều kết quả.</p>
 <h3>Điều kiện vào danh sách</h3><p>Cả hai kho đều có 100 hạng ở cùng loại bảng, cùng ngày, mỗi kho có ít nhất một tên khớp và hạng tốt nhất của ít nhất một kho thuộc Top 50. Lấy tối đa 10 nhóm theo điểm giảm dần, sau đó theo hạng tốt nhất và mã ngách. Ý tưởng là mẫu thử do TAKI đề xuất, có thể lặp lại qua các ngày.</p>
 ${table(['Điểm tối đa','Tiêu chí'],[['35','Hạng tốt nhất trong Top 10 / 25 / 50 / 100 được 35 / 28 / 20 / 10 điểm.'],['20','Có kết quả ở cả hai kho.'],['20','Mỗi kho có 1–3 tên khớp và đều có mặt trong Top 50. Cộng 10 nếu mỗi kho có từ 1 đến 5 tên nhưng chưa đạt mức trên.'],['10','Mỗi nước bổ sung có ít nhất một mã cùng kho và cùng loại bảng được 1 điểm.'],['10','Tối thiểu 3 lời chê 1–2 sao cùng chủ đề trong một mẫu ít nhất 10 nhận xét của một app.'],['5','Có app tăng ít nhất 10 bậc so với hôm qua, trong Top 100 cùng nguồn.']])}
 <h3>Ít đối thủ trong mẫu</h3><p>Ngách ít app phải đạt trọn 20 điểm về số tên khớp. Đối chiếu thêm tìm kiếm trong 7 ngày, yêu cầu mỗi kho có đủ 20 kết quả, từ 1 đến 5 tên khớp. Nếu bất kỳ mẫu nào có từ 6 tên khớp, loại khỏi bộ lọc ít app. Kết quả này bổ sung cho điểm từ bảng, không thay đổi thứ tự bản tin.</p>
 <p>Không suy ra tổng số đối thủ hay lượt cài từ vị trí xếp hạng. Phân loại phản hồi sử dụng mô hình Naive Bayes. Thiếu dữ liệu được để trống, không cộng điểm.</p>
 <h3>Nguồn ngày ${dayText(r.day)}</h3>${r.charts.map(c=>'<p>'+storeNames[c.store]+' · '+esc(categoryMap[c.category][0])+' · '+c.used+' hạng<small class="evidenceId">'+esc(c.id)+'</small></p>').join('')}<small>${r.version}</small>`);
}

function nSizeDialog(key){
 const i=nItem(key),r=nReport();
 const recent=r.volumes.filter(v=>v.topic===key).map(v=>`<div class="nFeedback"><b>${esc(storeNames[v.store])} · ${number(v.lower)} – ${number(v.upper)} lượt cài mới</b><p>${number(v.observed)} lượt cài · Mẫu chiếm ${number(v.share_low)}–${number(v.share_high)}%</p><small>${esc(v.sample_source)} · ${esc(v.share_source)} · ${localized(v.created_at)}</small></div>`).join('');
 hDialog('Quy mô · '+i.label,`<b>${countryNames[r.country]} · 30 ngày kết thúc ${dayText(r.day)}</b>
 <p>Ước tính lượt cài mới của ngách bằng số lượt quan sát chia cho khoảng tỷ trọng mẫu. Hai nguồn phải đo cùng loại lượt cài. Đây là kịch bản do người dùng nhập, chưa được hệ thống xác minh.</p>${recent}
 <form id="nVolume" data-key="${i.key}"><div class="hCols">
 <label>Kho ứng dụng<select name="store">${i.shops.filter(x=>x.entries).map(x=>'<option value="'+x.store+'">'+storeNames[x.store]+'</option>').join('')}</select></label>
 <label>Lượt cài mới đã đo trong mẫu<input required type="number" name="observed" min="1" max="10000000000" step="1"></label>
 <label>Tỷ trọng thấp nhất (%)<input name="low" type="number" min="0.01" max="100" step="0.01" required></label>
 <label>Tỷ trọng cao nhất (%)<input name="high" type="number" min="0.01" max="100" step="0.01" required></label></div>
 ${field('Nguồn lượt cài quan sát','sample','','text',220)}${field('Nguồn độc lập xác định tỷ trọng','benchmark','','text',220)}
 <label class="nCheck"><input type="checkbox" name="aligned" required> Hai nguồn cùng ngách, kho, quốc gia và kỳ 30 ngày.</label>
 <div id="nBounds" aria-live="polite"></div><div class="hFooter"><button class="btn blue" type="submit">Tính khoảng ước tính</button></div></form>`);
}
function nRefreshRows(){
 $('#nList').innerHTML=nList();$('#nMain').innerHTML=nDetail();
}
async function nReload(alive){
 const next=await call('niches',{day:nReport().day});
 if(!alive())return false;
 detail.niches=next;failure='';render();return true;
}
function nDownload(name,body){
 const a=document.createElement('a');
 const url=URL.createObjectURL(new Blob([body],{type:'text/markdown;charset=utf-8'}));
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
}
function nDisplaySpec(saved){
 const x=nSpec;
 hDialog(x.title,`<p>${saved?'Đã lưu tại Kho đặc tả · '+storeNames[x.store]:'Bản xem trước'} · ${esc(x.id.slice(0,10))}</p><pre class="hMD" tabindex="0">${esc(x.markdown)}</pre><div class="hFooter">${saved?nBtn('Kho đặc tả','archive',x.store,'soft','Archive'):nBtn('Lưu phiên bản','save',x.key,'soft','Save')}${nBtn('Tải .md','download','','blue','FileDown')}</div>`);
}
function nShowEvidence(){
 const el=$('#nEvidence');if(!el)return;
 el.open=true;el.scrollIntoView({block:'start'});
}
document.addEventListener('input',e=>{
 if(e.target.id==='nQuery'){nState.q=e.target.value;nState.notice='';nRefreshRows();}
 if(e.target.closest('#nVolume')){$('#nBounds').innerHTML='';}
});
document.addEventListener('change',e=>{
 if(e.target.dataset.field==='n-category'){nState.category=e.target.value;nState.notice='';nRefreshRows();}
});
document.addEventListener('submit',e=>{
 if(e.target.id!=='nVolume')return;
 e.preventDefault();
 const form=e.target;
 hWork(async alive=>{
  const args=Object.fromEntries(new FormData(form));
  const values={...nBody(form.dataset.key),...args,low:+args.low,high:+args.high,observed:+args.observed,aligned:args.aligned==='on'};
  const signature=JSON.stringify(args);
  const result=await call('niche-size',values,true);
  if(!alive()||signature!==JSON.stringify(Object.fromEntries(new FormData(form))))return;
  form.dataset.preview=result.id;
  $('#dialog [role=alert]').hidden=true;
  $('#nBounds').innerHTML=`<div class="nFeedback"><b>${number(result.lower)} – ${number(result.upper)} lượt cài mới trong 30 ngày</b><p>${number(values.observed)} / ${number(values.high)}% đến ${number(values.observed)} / ${number(values.low)}%. Sai lệch tỷ trọng có thể làm thay đổi đáng kể kết quả.</p>${nBtn('Lưu kịch bản','save-size',form.dataset.key,'soft','Save')}</div>`;
  $('#nBounds').scrollIntoView({block:'nearest'});
 });
});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act^="n-"]');if(!el||hBusy||pending)return;
 const {act,arg}=el.dataset,r=nReport(),d=$('#dialog');
 if(!r)return;
 if(act==='n-help'){nHelp();return;}
 if(act==='n-view'||act==='n-reset'){
  nState.view=act==='n-view'?arg:'all';nState.category='any';nState.notice='';nState.q='';nState.key='';render();return;
 }
 if(act==='n-select'){nState.key=arg;nState.notice='';nRefreshRows();if(innerWidth<920)$('#nMain').scrollIntoView({block:'start'});return;}
 if(act==='n-size'){nSizeDialog(arg);return;}
 if(act==='n-competitors'){nShowEvidence();return;}
 if(act==='n-inspect'){const [key,store,id]=arg.split('|'),a=nItem(key).apps.find(x=>x.store===store&&x.id===id);navigate({page:'hunter',...nScope(a,r)});return;}
 if(act==='n-download'){nDownload(nSpec.filename,nSpec.markdown);return;}
 if(act==='n-archive'){d.close();hArchiveOnLoad=true;navigate({page:'hunter',store:arg,category:'all',collection:'top_free',app:'',day:''});return;}
 hWork(async alive=>{
  if(act==='n-refresh'){
   const res=await call('daily-ideas',{day:r.day},true);
   if(!alive())return;
   if(await nReload(alive))toast('Đã kiểm tra '+res.positions+' vị trí và lưu '+res.picks.length+' ý tưởng.');
  }
  if(act==='n-probe'){
   el.textContent='Đang đối chiếu…';
   const result=await call('niche-search',nBody(arg),true);if(!alive())return;
   nState.notice=result.results.map(s=>storeNames[s.store]+' · '+(s.ok?s.count+' kết quả nguồn':s.error)).join(' / ');
   nState.view='all';nState.key=arg;
   if(await nReload(alive))nShowEvidence();
  }
  if(act==='n-preview'){
   const x=await call('idea-spec',nBody(arg));if(!alive())return;
   nSpec={...x,key:arg};nDisplaySpec(false);
  }
  if(act==='n-save'){
   const x=await call('save-idea-spec',{...nBody(arg),previewId:nSpec.id},true);
   if(!alive())return;nSpec={...x,key:arg};nDisplaySpec(true);
  }
  if(act==='n-report'){
   const x=await call('niche-report',nBody());if(alive())nDownload(x.filename,x.markdown);
  }
  if(act==='n-save-size'){
   const form=$('#nVolume');
   const args=Object.fromEntries(new FormData(form));
   const result=await call('niche-size',{...nBody(arg),...args,low:+args.low,high:+args.high,observed:+args.observed,aligned:args.aligned==='on',save:true,previewId:form.dataset.preview},true);
   if(!alive())return;
   if(await nReload(alive)){d.close();toast('Đã lưu kịch bản '+number(result.lower)+' – '+number(result.upper)+' lượt cài mới.');}
  }
 });
});

