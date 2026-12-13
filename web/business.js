let bi={};
const biR=()=>detail.business;
const biTopic=key=>biR().topics.find(t=>t.key===key);
const biBtn=(label,act,arg='',cls='',symbol='')=>button(label,'bi-'+act,arg,cls,symbol);
const biStores=[['','Hai kho'],...Object.entries(storeNames)];
const biFmt=x=>number(x)+' ₫';
const biPay=x=>x==null?'Chưa hoàn vốn':x===0?'Không có vốn đầu tư':number(x)+' tháng';
function biStart(r){
 const t=r.topics.find(x=>x.key===state.niche)||r.topics[0];
 bi={tab:state.niche&&t?.key===state.niche?'cost':'top',key:t?.key||'',ref:t?.best,store:'',group:'',topic:'',level:'',signal:'',search:'',limit:12,grouped:false,form:{},result:null};
 biReset(t,state.store);
}
function biReset(t,store){
 const shop=t?.shops.find(s=>s.store===store&&s.entries>0)||t?.shops.find(s=>s.entries>0);
 bi.form={title:t?.name||'',store:shop?.store||'ios',model:'plan',measured:false};
 bi.formKey=t?.key;bi.result=null;
}
function biHeader(dates){
 const r=biR();
 return `<div class="liveHead"><div><h1>Hiệu quả kinh doanh</h1><span class="statusMsg">Business Intelligence · V1.9 ${r?'· Bảng miễn phí ngày '+dayText(r.day):''}</span></div>
 <div class="filters">${select('country','Quốc gia',Object.entries(countryNames),state.country)}${select('day','Ngày dữ liệu',dates,state.day)}
 ${r?.positions?`<a class="btn soft biDownload" href="/business/${r.country}/${r.day}.zip" download>${icon('Download')} Báo cáo ZIP</a>`:''}</div></div>`;
}
function biView(){
 const r=biR(),n=r.moves.filter(x=>x.burst).length;
 const stats=[[r.positions,'Vị trí đã quét',r.charts.length+' bảng trong ngày'],[r.ranked.length,'Hồ sơ khớp',r.topics.length+' ngách nhận diện'],[r.withHistory?n:'—','Tăng mạnh',r.withHistory?r.withHistory+'/'+r.charts.length+' bảng có mốc so sánh':'Cần thêm ngày đối chiếu'],[r.moves.filter(a=>a.recent).length,'Ra mắt gần đây',r.releaseCount+' vị trí có ngày phát hành']];
 return `<div class="biWrap"><div class="biKpis">${stats.map(([n,label,note])=>`<div><small>${label}</small><strong>${n}</strong><small>${note}</small></div>`).join('')}</div>
 <div class="biStrip"><div class="biTabs">${[['top','Top 100'],['moves','Phát hiện sớm'],['cost','Tính hiệu quả'],['saved','Đã lưu · '+detail.history.length]].map(([id,label])=>biBtn(label,'tab',id,bi.tab===id?'here':'')).join('')}</div>${biBtn('Cách tính','method','','link','CircleHelp')}</div>
 ${bi.method?panel('Phạm vi và cách chấm điểm',r.guide.map(t=>'<p>'+esc(t)+'</p>').join('')+'<p>Mật độ là chỉ báo cạnh tranh trong mẫu. Độ phủ cho biết tỷ trọng tiêu chí có dữ liệu. Điểm chỉ dùng để chọn mục cần kiểm chứng.</p>'):''}
 ${bi.tab==='saved'?biArchive():!r.positions?panel('Chưa có bảng miễn phí',msg('Đổi ngày hoặc quốc gia. Các kịch bản đã lưu vẫn có trong mục Đã lưu.')):bi.tab==='moves'?biMoves():!r.topics.length?msg('Chưa có hồ sơ khớp danh mục ngách. Mở Phát hiện sớm để xem tín hiệu ở mọi ứng dụng.'):bi.tab==='cost'?biCost():biTop()}</div>`;
}
function biOptions(){return biR().topics.map(t=>[t.key,t.label]).sort((a,b)=>a[1].localeCompare(b[1],'vi'));}
function biTop(){
 return `<div class="biFilters"><input id="biQuery" type="search" placeholder="Tìm app, ngách, ý tưởng…" aria-label="Tìm cơ hội" value="${esc(bi.search)}">
 ${select('bi-store','Lọc kho',biStores,bi.store)}${select('bi-group','Lọc loại bảng',[['','App và game'],['all','Tổng hợp'],['games','Trò chơi']],bi.group)}
 ${select('bi-topic','Lọc ngách',[['','Mọi ngách'],...biOptions()],bi.topic)}
 ${select('bi-level','Cạnh tranh',[['','Mọi mật độ'],...['Ít','Vừa','Nhiều','Thiếu bảng'].map(x=>[x,x])],bi.level)}
 <label><input type="checkbox" data-field="bi-grouped" ${bi.grouped?'checked':''}> Gộp theo ngách</label></div><div id="biRank">${biRanking()}</div>`;
}
function biFiltered(){
 const q=norm(bi.search),seen=new Set();
 return biR().ranked.filter(a=>{
  const t=biTopic(a.key);
  if(bi.store&&a.store!==bi.store||bi.group&&a.category!==bi.group||bi.topic&&a.key!==bi.topic||bi.level&&a.competition.level!==bi.level)return false;
  if(q&&!norm([a.id,a.name,a.publisher,t.name,t.label].join(' ')).includes(q))return false;
  if(bi.grouped&&seen.has(a.key))return false;
  seen.add(a.key);return true;
 }).slice(0,100);
}
function biRanking(){
 const rows=biFiltered();
 if(!rows.length)return panel('Chưa có kết quả',msg('Thử bỏ một điều kiện lọc hoặc chọn ngách khác.'),biBtn('Xóa bộ lọc','clear','','soft'));
 const active=rows.find(x=>x.ref===bi.ref)||rows[0];
 bi.ref=active.ref;bi.key=active.key;
 const list=rows.slice(0,bi.limit).map((x,i)=>{
  const t=biTopic(x.key);
  return `<button type="button" class="biRow" data-act="bi-select" data-arg="${esc(x.ref)}" aria-pressed="${x.ref===active.ref}">
   <span class="biNo">${i+1}</span>${x.image?`<img alt="" loading="lazy" referrerpolicy="no-referrer" src="${esc(x.image)}">`:`<span class="biIcon">${icon('AppWindow')}</span>`}
   <span class="biIdentity"><b>${esc(bi.grouped?t.name:x.name)}</b><small>${esc(t.label)} · ${storeNames[x.store]} #${x.rank}</small></span>
   <span class="biScore"><b>${x.score}</b><small>${x.competition.level}</small></span></button>`;
 }).join('');
 return `<div class="biGrid"><section class="box biBoard"><div class="biBoardHead"><b>${bi.grouped?'Ngách nổi bật':'Top '+rows.length+' hồ sơ'}</b><small>${bi.grouped?rows.length+' ngách':new Set(rows.map(a=>a.key)).size+' ngách'} · Điểm / 100</small></div>
 <div class="biList">${list}${rows.length>bi.limit?biBtn('Xem thêm '+Math.min(20,rows.length-bi.limit)+' dòng','more','','link'):''}</div>
 <p class="biSub">Mỗi kho và loại bảng được tính riêng. Gộp để xem hồ sơ dẫn đầu từng ngách.</p></section>
 <div id="biInsight">${biInsight(active)}</div></div>`;
}
function biInsight(a){
 const t=biTopic(a.key),r=biR(),chart=r.charts.find(c=>c.id===a.chart_id);
 const density=t.shops.map(s=>`<div><small>${storeNames[s.store]}</small><b>${s.index===null?'Thiếu bảng':s.level+' · '+s.index+'/100'}</b>
 <div class="biMeter"><i style="width:${s.index||0}%"></i></div><small>${s.depth?s.entries+'/'+s.depth+' hồ sơ · '+s.top+' trong Top 20':'Chưa có dữ liệu'}</small></div>`).join('');
 const metrics=Object.entries(r.weights).map(([k,w])=>`<div><span>${r.descriptions[k]}</span><strong>${a.factors[k]??'—'} / ${w}</strong></div>`).join('');
 return `<section class="box biInsight"><div class="biHero"><div><small>${icon('Sparkles',16)} Gợi ý thử nghiệm · ${t.label}</small><h2>${esc(t.name)}</h2><p>${esc(t.promise)}</p></div><div class="biRing" style="--point:${a.score}%"><strong>${a.score}</strong><small>/ 100</small></div></div>
 <div class="biLine"><div><b>${esc(a.name)}</b><small>${storeNames[a.store]} · ${categoryMap[a.category][0]} #${a.rank} · ${a.countries.length}/${a.markets} thị trường</small></div>${biBtn('Hồ sơ','rival',a.ref,'link','ScanSearch')}</div>
 <details class="biProof"><summary>Điểm hồ sơ và nguồn · Độ phủ ${a.coverage}%</summary><div class="biPoints">${metrics}</div><p>${esc(chart.source)} · ${dayText(r.day)} · Khớp “${esc(a.match)}”</p><small>${esc(a.chart_id)}</small></details>
 <h3>Cạnh tranh trong ngách</h3><div class="biDensity">${density}</div>
 <h3>Vì sao nên kiểm chứng</h3><p>${esc(t.proof.join(' '))}</p><p class="biHint">${esc(t.risks)}</p>
 <h3>${t.action} · ${esc(t.labelFocus)}</h3><p>${esc(t.audience)}. ${esc(t.move)}</p>
 <ol>${t.features.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol><p class="biSub">Mục tiêu thử nghiệm · 7/10 người mới có thể ${esc(t.goal)}.</p>
 <div class="biActions">${biBtn('Tính chi phí và hoàn vốn','estimate',a.ref,'blue','ChartNoAxesCombined')}${biBtn('Tạo đặc tả','build',a.ref,'soft','WandSparkles')}</div></section>`;
}
function biMoves(){
 const r=biR(),items=r.moves.filter(a=>(!bi.store||a.store===bi.store)&&(!bi.signal||a[bi.signal]));
 const warning=r.withHistory?'Đủ mốc đối chiếu cho '+r.withHistory+'/'+r.charts.length+' bảng. Dấu gạch là thiếu hạng, không quy đổi thành số 0.':'Chưa có cùng bảng ở ngày liền trước hoặc 7 ngày trước. Hiện chỉ xác định được ngày ra mắt khi kho công bố.';
 return `<div class="biFilters">${select('bi-store','Lọc kho',biStores,bi.store)}${select('bi-signal','Loại tín hiệu',[['','Mọi tín hiệu'],['burst','Tăng mạnh'],['entered','Vào Top 50'],['recent','Ra mắt ≤90 ngày']],bi.signal)}</div>`+
 panel('Tín hiệu trên toàn bảng · '+items.length,`<p class="biHint">${warning}</p>`+table(['Ứng dụng','Kho và bảng','Hạng','1 ngày','7 ngày','Tín hiệu','Ngày phát hành'],items.map(a=>[
  biBtn(a.name,'rival',a.ref,'link'),storeNames[a.store]+' · '+categoryMap[a.category][0],'#'+a.rank,delta(a.d1),delta(a.d7),esc(a.flags.join(' · ')),dayText(a.released?.slice(0,10))])));
}


function biInput(key,label,kind='number',min=0,max=1e12,step=1){
 const value=bi.form[key]??'';
 return `<label class="${kind==='text'?'biWide':''}">${label}<input name="${key}" type="${kind}" value="${esc(value)}" required ${kind==='text'?'maxlength="'+max+'"':`min="${min}" max="${max}" step="${step}"`}></label>`;
}
function biPair(a,b){return '<div class="biPair">'+a+b+'</div>';}
function biCheck(key,label){return `<label class="biCheck"><input type="checkbox" required name="${key}" ${bi.form[key]?'checked':''}> ${label}</label>`;}
function biVolume(){return biR().volumes.find(v=>v.store===bi.form.store&&v.topic===bi.key);}
function biCost(){
 const r=biR(),t=biTopic(bi.key),f=bi.form,v=biVolume();
 const methods=[['plan','Dự kiến lượt cài app'],['sample','Từ mẫu thị phần']];
 if(v)methods.push(['saved','Từ ước lượng đã lưu']);
 const rate=(k,label)=>biInput(k,label+' (%)','number',0,100,'any');
 const source=f.model==='plan'?biPair(biInput('low','Cài mới thấp'),biInput('high','Cài mới cao')):
 (f.model==='sample'?`<p>Lấy số cài của một app đối chứng. Trong mẫu độc lập gồm lượt cài cả ngách, đếm số lần cài chính app đó.</p>
 ${biInput('observed','Lượt cài đã biết của app đối chứng','number',1,1e10)}
 ${biPair(biInput('hits','Cài app đó trong mẫu','number',1,1e8),biInput('size','Tổng mẫu ngách','number',1,1e8))}
 ${biInput('source','Nguồn lượng cài','text',0,180)}${biInput('panel','Nguồn mẫu độc lập','text',0,180)}
 ${biCheck('aligned','Cùng kỳ 30 ngày, kho, ngách và quốc gia. Mẫu có tính đại diện.') }`:
 `<p>${number(v?.observed)} cài · ${v?.share_low}–${v?.share_high}% thị phần đối chứng. ${esc(v?.sample_source)} · ${esc(v?.share_source)}</p>`)+biPair(rate('captureLow','Thị phần app thấp'),rate('captureHigh','Thị phần app cao'));
 return `<div class="biCost"><section class="box"><div class="biLine"><h2>Giả định dự án</h2>${biBtn('Điền ví dụ','demo','','soft')}</div>
 <form id="biForm"><div class="biPair">${select('bi-key','Ngách dự án',biOptions(),t.key)}${select('bi-shop','Kho dự án',t.shops.filter(s=>s.entries>0).map(s=>[s.store,storeNames[s.store]]),f.store)}</div>
 ${biInput('title','Tên kịch bản','text',0,100)}
 <h3>Lượt cài trong 30 ngày</h3><small>Kỳ tham chiếu kết thúc ${dayText(r.day)} · ${countryNames[r.country]}</small>
 ${select('bi-model','Cách tính lượt cài',methods,f.model)}${source}
 <h3>Doanh thu từ lượt cài mới</h3>
 ${biPair(biInput('price','Giá mỗi lần mua (₫)','number',1,1e9),rate('fee','Khấu trừ'))}
 ${select('bi-measured','Cách tính chuyển đổi',[['no','Tỷ lệ trả tiền giả định'],['yes','Có mẫu thử giá']],f.measured?'yes':'no')}
 ${f.measured?biPair(biInput('paid','Số người trả tiền'),biInput('trial','Số lượt cài thử','number',1,1e8))+biInput('evidence','Nguồn thử giá','text',0,180)+biCheck('samePrice','Mẫu độc lập, đại diện, cùng giá và điều kiện trong 30 ngày.'):biPair(rate('rateLow','Trả tiền thấp'),rate('rateHigh','Trả tiền cao'))}
 <h3>Chi phí dự kiến (₫)</h3>
 ${biPair(biInput('days','Tổng ngày công','number',0,1e5),biInput('rate','Đơn giá ngày công','number',0,1e8))}
 ${biInput('setup','Chi phí một lần khác')}
 ${biPair(biInput('operating','Vận hành / tháng'),biInput('marketing','Tiếp thị / tháng'))}
 <button class="btn blue" type="submit">Tính ba kịch bản</button></form></section><div id="biOutput" aria-live="polite">${biResult()}</div></div>`;
}
function biResult(){
 const t=biTopic(bi.key),p=bi.result;
 if(!p)return panel('Hiệu quả dự kiến',`<div class="biEmpty">${icon('ChartNoAxesCombined',32)}<h3>${esc(t.name)}</h3><p>${esc(t.promise)}</p><p>${esc(t.price)}</p></div>
 <p>Nhập khoảng cài đặt cho app dự kiến, hoặc dùng dữ liệu thị phần có nguồn để suy ra quy mô ngách. Điền 0 cho chi phí không phát sinh.</p>
 <p>Chọn <b>Điền ví dụ</b> để thử số giả định. Mọi kết quả đều tính riêng cho một kho và một quốc gia.</p>
 <p class="biHint">Thứ hạng không cho biết lượt cài và doanh thu thực. Chỉ hiện khoảng tin cậy khi đã có mẫu phù hợp.</p>`);
 const m=p.model,b=m.scenarios[1],fmt=x=>x===null?'—':number(x),pct=x=>(100*x).toLocaleString('vi-VN',{maximumFractionDigits:3})+'%';
 const inputs=[[ 'Cài mới',a=>number(a.downloads)],['Tỷ lệ trả tiền',a=>pct(a.conversion)],['Người mua',a=>number(a.buyers)],['Doanh thu gộp',a=>number(a.gross)],['Sau khấu trừ',a=>number(a.revenue)],['Còn lại / tháng',a=>number(a.cash)],['Hoàn vốn',a=>biPay(a.payback)],['Sau 12 tháng',a=>number(a.year)]];
 const range=m.totals?'<p>Ước lượng ngách 30 ngày · <b>'+number(m.totals[0])+' – '+number(m.totals[2])+' lượt cài</b></p>':'';
 const matrix=table(['Chỉ số',...m.scenarios.map(a=>a.name)],inputs.map(([label,fn])=>[label,...m.scenarios.map(a=>fn(a))]));
 const bars=b.balance,low=Math.min(0,...bars),high=Math.max(0,...bars),span=high-low||1;
 const y=n=>Math.round(14+122*(high-n)/span);
 const line=bars.map((n,i)=>(i?'L':'M')+(12+37*i)+' '+y(n)).join('');
 return `<section class="box biResult"><div class="biLine"><div><small>${p.created?'Đã lưu · '+localized(p.created):'Bản tính thử'} · ${dayText(p.day)} · ${storeNames[p.store]}</small><h2>${esc(m.config.title)}</h2></div>${biBtn('Tải JSON','json','','link','Download')}</div>
 <div class="biDark"><small>Vốn ban đầu</small><b>${biFmt(m.cost)}</b><p>Chi phí mỗi tháng · ${biFmt(m.fixed)}</p></div>
 <h3>Dòng tiền tích lũy · Kịch bản cơ sở</h3>
 <svg viewBox="0 0 468 164" class="biChart" role="img" aria-label="Dòng tiền tích lũy sau 12 tháng ${biFmt(b.year)}">
 <path d="M12 ${y(0)} H456" stroke="#92a4bc" stroke-dasharray="5 4"/><path d="${line}" fill="none" stroke="${b.year<0?'#bb5428':'#1c60e2'}" stroke-width="3"/>
 ${bars.map((v,i)=>`<circle cx="${12+37*i}" cy="${y(v)}" r="4" fill="${v<0?'#bf5627':'#21735e'}"><title>Tháng ${i} · ${biFmt(v)}</title></circle>`).join('')}
 ${[0,3,6,9,12].map(i=>`<text x="${12+37*i}" y="159" text-anchor="middle" fill="#49617b" font-size="12">T${i}</text>`).join('')}</svg>
 <div class="biLine"><span>Khởi điểm · ${biFmt(-m.cost||0)}</span><b>T12 · ${biFmt(b.year)}</b></div>
 <h3>Ba kịch bản · Đơn vị VND</h3>${matrix}
 <p>Người mua tối thiểu mỗi tháng để bù chi phí vận hành · <b>${fmt(m.breakeven)}</b>. Để thu hồi cả vốn trong 12 tháng · <b>${fmt(m.hurdle)}</b>.</p>
 <p class="biHint">${esc(m.next)}</p>${range}
 <p>${esc(m.quality)}</p>
 ${m.interval?`<p>Thị phần đối chứng · ${pct(m.interval[0])} – ${pct(m.interval[2])} (Wilson 95%).</p>`:''}
 ${m.calibration?`<p>Tỷ lệ trả tiền · ${pct(m.conversion[0])} – ${pct(m.conversion[2])} (Wilson 95%, ${m.calibration.paid}/${m.calibration.trial}).</p>`:''}
 <p class="biSub">${m.warning}</p><div class="biActions">${p.created?'':biBtn('Lưu kịch bản','save','','blue','Save')}${biBtn('Tạo đặc tả','build',p.refs[0].ref,'soft','WandSparkles')}</div></section>`;
}
function biArchive(){
 return panel('Kịch bản theo thị trường · '+countryNames[biR().country],detail.history.length?table(['Kịch bản','Kho','Ngày bảng','Vốn đầu tư','Còn lại / tháng','Hoàn vốn',''],detail.history.map(x=>[esc(x.title),storeNames[x.store],dayText(x.data_day),biFmt(x.cost),biFmt(x.cash),biPay(x.payback),biBtn('Mở','restore',x.id,'soft')])):msg('Chưa lưu kịch bản nào. Tính thử và lưu để so sánh dòng tiền.'));}


function biInvalidate(){
 if(!bi.result)return;
 bi.result=null;
 const out=$('#biOutput');if(out)out.innerHTML=biResult();
}
function biRead(){
 const form=$('#biForm');if(!form)return;
 for(const el of form.elements){
  if(!el.name)continue;
  bi.form[el.name]=el.type==='checkbox'?el.checked:el.type==='number'?(el.value===''?'':Number(el.value)):el.value;
 }
}
function biRun(save=false){
 biRead();
 const {store,...input}=bi.form;
 const args={store,input:{...input,volumeId:biVolume()?.id},day:biR().day,key:bi.key,save,previewId:bi.result?.id};
 const requestTicket=ticket;
 hWork(async alive=>{
  const form=$('#biForm');const controls=form.querySelectorAll('input,select');controls.forEach(x=>x.disabled=true);
  try{
   const p=await call('business-case',args,true);
   if(!alive()||ticket!==requestTicket)return;
   bi.result=p;failure='';
   if(save){
    const a=await call('business-history');
    if(!alive())return;
    detail.history=a.items;toast('Đã lưu kịch bản '+p.id.slice(0,8)+'.');
   }
   render();$('#biOutput')?.scrollIntoView({block:'nearest'});
  }finally{controls.forEach(x=>x.disabled=false);}
 });
}
function biFilter(){
 const box=$('#biRank');if(!box)return;
 const pos=$('.biList')?.scrollTop||0;box.innerHTML=biRanking();
 if($('.biList'))$('.biList').scrollTop=pos;
}
document.addEventListener('submit',e=>{
 if(e.target.id==='biForm'){e.preventDefault();if(!pending&&!hBusy)biRun();}
});
document.addEventListener('input',e=>{
 if(e.target.id==='biQuery'){bi.search=e.target.value;bi.limit=12;biFilter();}
 if(e.target.closest('#biForm')&&e.target.name){
  const form=e.target.form;
  if(['price','paid','trial','evidence'].includes(e.target.name)&&form.elements.samePrice)form.elements.samePrice.checked=false;
  if(['observed','size','hits','source','panel'].includes(e.target.name)&&form.elements.aligned)form.elements.aligned.checked=false;
  biRead();biInvalidate();
 }
});
document.addEventListener('change',e=>{
 const el=e.target,k=el.dataset.field,v=el.value;
 if(!k?.startsWith('bi-')||!biR())return;
 const field=k.slice(3);
 if(el.closest('#biForm')){
  biRead();biInvalidate();
  if(field==='key'){bi.key=v;bi.ref=biTopic(v).best;biReset(biTopic(v),bi.form.store);}
  if(field==='shop'){bi.form.store=v;bi.form.model='plan';bi.form.aligned=false;bi.form.samePrice=false;}
  if(field==='model')bi.form.model=v;
  if(field==='measured')bi.form.measured=v==='yes';
  if(el.name)return;
 }else{
  bi[field]=field==='grouped'?el.checked:v;bi.limit=12;bi.ref='';
 }
 failure='';render();
});
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act^="bi-"]');if(!el||pending||hBusy)return;
 const act=el.dataset.act.slice(3),arg=el.dataset.arg;
 if(act==='open'){navigate({page:'business',day:bd.bundle.day,niche:arg,app:'',category:'all',collection:'top_free'});return;}
 const r=biR();if(!r)return;
 const app=r.ranked.find(a=>a.ref===arg)||r.moves.find(a=>a.ref===arg);
 if(act==='rival'&&app){navigate({page:'rivals',store:app.store,app:app.id,category:app.category,collection:'top_free',day:r.day});return;}
 if(act==='build'){
  const t=biTopic(bi.key);
  navigate({page:'builder',store:app?.store||state.store,niche:t.key,app:app?.id||'',day:r.day,category:'all',collection:'top_free'});return;
 }
 if(act==='select'){
  bi.ref=arg;bi.key=app.key;biFilter();
  if(window.matchMedia('(max-width: 980px)').matches)$('#biInsight')?.scrollIntoView({block:'start'});return;
 }
 if(act==='more'){bi.limit+=20;biFilter();return;}
 if(act==='clear'){biStart(r);render();return;}
 if(act==='method'){bi.method=!bi.method;biRead();render();return;}
 if(act==='save'){if(bi.result&&!bi.result.created)biRun(true);return;}
 if(act==='json'&&bi.result){bdDownload('TAKI_'+bi.key+'_'+bi.result.day+'.json',JSON.stringify(bi.result,null,2),'application/json');return;}
 if(act==='restore'){
  const item=detail.history.find(x=>x.id===arg);
  if(!item)return;
  hWork(async alive=>{
   const [p,board]=await Promise.all([call('business-history',{caseId:item.id}),item.data_day===r.day?r:call('business',{day:item.data_day})]);
   if(!alive())return;
   if(!board.topics.some(t=>t.key===p.key)){bdDownload('TAKI_'+p.key+'_'+p.day+'.json',JSON.stringify(p,null,2),'application/json');toast('Ngách đã đổi, đã tải bản lưu gốc.');return;}
   state.day=p.day;state.niche=p.key;
   const params=new URLSearchParams(location.hash.slice(1));params.set('d',p.day);params.set('n',p.key);params.set('s',p.store);history.replaceState(null,'','#'+params);
   detail.business=board;data.dates=board.dates;biStart(board);bi.tab='cost';bi.result=p;bi.key=p.key;bi.formKey=p.key;bi.form={...p.model.config,store:p.store};
   failure='';render();
  });return;
 }
 if(act==='demo'){
  bi.form={title:'Ví dụ · '+biTopic(bi.key).name,model:'plan',store:bi.form.store,low:3000,high:9000,price:99000,fee:15,rateLow:1,rateHigh:4,days:40,rate:1500000,setup:10000000,operating:3500000,marketing:4500000,measured:false};
  bi.result=null;failure='';render();biRun();return;
 }
 if(act==='estimate'||act==='tab'){
  biRead();const tab=act==='estimate'?'cost':arg;
  if(tab==='cost'&&bi.key&&(bi.formKey!==bi.key||act==='estimate'&&app?.store!==bi.form.store)&&bi.tab!=='cost'){biReset(biTopic(bi.key),app?.store||bi.store||r.ranked.find(a=>a.ref===bi.ref)?.store);}
  if(tab==='cost')bi.formKey=bi.key;
  bi.tab=tab;failure='';render();$('.biStrip')?.scrollIntoView({block:'nearest'});
 }
});

