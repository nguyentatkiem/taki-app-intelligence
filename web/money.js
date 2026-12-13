let mr={};
const mrBtn=(label,action,arg='',cls='',glyph='')=>button(label,'mr-'+action,arg,cls,glyph);
const mrStore=[['','Cả hai kho'],...Object.entries(storeNames)];
const mrRank=v=>v==null?'—':'#'+v;
function moneyStart(b){
 mr={tab:'top',ref:b.top[0]||b.records[0]?.ref,store:'',effort:'',channel:'',search:'',type:'top_paid',category:'all',limit:18,rate:b.rate,plan:null};
}
function moneyHeader(dates){
 const b=detail.money;
 return `<div class="liveHead"><div><h1>AI Money Radar</h1><span class="statusMsg">Xếp hạng trả phí và doanh thu cao${b?' · '+dayText(b.day):''}</span></div><div class="filters">${select('country','Thị trường',Object.entries(countryNames),state.country)}${select('day','Ngày quan sát',dates,state.day)}${b&&(b.charts.length||b.themes.length)?mrBtn('Tải báo cáo','export','','blue','Download'):''}</div></div>`;
}
function moneyView(){
 const b=detail.money,c=b.counts;
 const kpis=[['Ứng dụng trả phí',c.paid],['Ứng dụng hạng doanh thu',c.gross],['Có mặt ở cả hai bảng',c.dual],['MVP khớp trong tháng',b.themes.length]];
 return `<div class="scApp mrApp"><div class="scBar">${kpis.map(([label,v])=>'<div><span>'+label+'</span><strong>'+number(v)+'</strong></div>').join('')}</div>
 <div class="scTabs">${[['top','Top 100 cơ hội'],['raw','Bảng gốc'],['month','Danh mục tháng'],['method','Nguồn và cách tính']].map(([key,label])=>mrBtn(label,'tab',key,key===mr.tab?'active':'')).join('')}</div>
 ${mr.tab==='month'?moneyMonth():mr.tab==='method'?moneyMethod():moneyListPanel()}</div>`;
}
function moneyListPanel(){
 const raw=mr.tab==='raw';
 return `<div class="scFilters"><input type="search" id="mrQuery" aria-label="Tìm ứng dụng" placeholder="Tìm tên, mã app hoặc nhà phát hành" value="${esc(mr.search)}">${select('mr-store','Lọc kho',mrStore,mr.store)}${raw?select('mr-type','Loại bảng',[['top_paid','Trả phí'],['top_grossing','Doanh thu cao']],mr.type)+select('mr-category','Danh mục',[['all','Tổng hợp'],['games','Trò chơi']],mr.category):select('mr-effort','Độ khó MVP',[['','Mọi độ khó'],...Object.entries(detail.money.efforts).map(([k,e])=>[k,e.label])],mr.effort)+select('mr-channel','Tín hiệu thương mại',[['','Mọi tín hiệu'],['paid','Có hạng trả phí'],['gross','Có hạng doanh thu'],['dual','Cả hai loại bảng']],mr.channel)}</div>
 <p class="scHint">${raw?'Thứ hạng trên từng kho trong cùng loại bảng và danh mục.':'Tối đa 100 hồ sơ theo kho có tín hiệu thương mại và có ý tưởng phù hợp cho một người thử nghiệm.'}</p><div id="mrBody">${moneyList()}</div>`;
}
function moneyList(){
 const b=detail.money,raw=mr.tab==='raw';
 const items=b.records.filter(a=>(!mr.store||a.store===mr.store)&&(!mr.search||norm([a.title,a.publisher,a.id].join(' ')).includes(norm(mr.search)))).map(a=>{
  const s=a.signals.find(x=>x.collection===mr.type&&x.category===mr.category);
  return {a,s};
 }).filter(({a,s})=>{
  if(raw)return s;
  if(!a.key||mr.effort&&b.catalog[a.key].effort!==mr.effort)return false;
  return !mr.channel||(mr.channel==='dual'?a.paid&&a.gross:a[mr.channel]);
 }).sort((x,y)=>raw?x.s.rank-y.s.rank||x.a.ref.localeCompare(y.a.ref):y.a.score-x.a.score||x.a.best-y.a.best||y.a.days-x.a.days||x.a.ref.localeCompare(y.a.ref));
 const rows=raw?items:items.slice(0,100);
 if(!rows.length)return panel('Chưa có ứng dụng phù hợp',msg(b.charts.length?'Thử đổi bộ lọc hoặc xem Bảng gốc.':'Chọn thị trường có dữ liệu hoặc mở Nguồn và cách tính để lấy bảng.'));
 const focus=rows.find(x=>x.a.ref===mr.ref)||rows[0];mr.ref=focus.a.ref;
 return `<div class="scGrid"><section class="box scSide"><div class="scSideHead"><b>${number(rows.length)} hồ sơ</b><span>${raw?'Hạng trên kho':'Điểm / 100'}</span></div><div class="scList">${rows.slice(0,mr.limit).map(({a,s},i)=>`<button class="scRank mrRow" data-act="mr-focus" data-arg="${esc(a.ref)}" aria-pressed="${a.ref===mr.ref}"><span>${i+1}</span><span class="scLabel"><b>${esc(a.title)}</b><small>${storeNames[a.store]} · ${raw?esc(a.publisher||a.id):esc(b.catalog[a.key].name)}</small></span><strong>${raw?mrRank(s.rank):a.score}</strong></button>`).join('')}${rows.length>mr.limit?mrBtn('Xem thêm','more','','link'):''}</div></section><div id="mrDetail">${moneyDetail(focus.a)}</div></div>`;
}
function moneyCost(t){
 const e=detail.money.efforts[t.effort],[lo,hi]=e.days;
 return `<div class="mrBudget"><b>Độ khó ${esc(e.label.toLowerCase())} · ${lo}–${hi} ngày công</b><p>${esc(e.work)}</p><label>Đơn giá giả định (đồng/ngày) <input id="mrRate" required type="number" min="1" max="100000000" step="1" value="${mr.rate}"></label>
 <strong id="mrTotal" data-lo="${lo}" data-hi="${hi}">${number(lo*mr.rate)} – ${number(hi*mr.rate)} ₫</strong><small>Công làm MVP một nền tảng. Chưa tính vận hành và tiếp thị.</small></div>`;
}
function moneyDetail(a){
 const b=detail.money,t=b.catalog[a.key],p=a.profile,s=a.signals[0];
 const idea=t?`<div class="scIdea"><small>MVP cho một người · ${esc(t.label)}</small><h3>${esc(t.name)}</h3><p>${esc(t.audience)}. ${esc(t.promise)}</p><p>${esc(t.price)}</p>${moneyCost(t)}${mrBtn("Xem phiếu kiểm chứng","validate",t.key,"soft")}</div>
 <details><summary>Vì sao được ${a.score} điểm</summary><p>Hạng ${a.factors[0]}/45 · Hai loại bảng ${a.factors[1]}/15 · Số ngày ${a.factors[2]}/15 · Độ khó ${a.factors[3]}/25.</p><p>Tên khớp “${esc(a.word)}”. Cần kiểm tra nhu cầu với đúng nhóm khách hàng.</p></details>`:msg('Chưa ghép được một MVP cụ thể từ tên ứng dụng.');
 return `<section class="box scDetail"><div class="scFlex"><div><h2>${esc(a.title)}</h2><small>${storeNames[a.store]} · ${esc(a.publisher||a.id)}</small></div>${mrBtn('Hồ sơ đối thủ','rival',a.ref,'soft')}</div>
 <div class="scFacts"><div><small>Trả phí tốt nhất</small><b>${mrRank(a.paid)}</b></div><div><small>Doanh thu tốt nhất</small><b>${mrRank(a.gross)}</b></div><div><small>Trong tháng</small><b>${a.days} ngày</b></div></div>${idea}
 <h3>Mô hình kiếm tiền trên kho</h3>${table(['Tín hiệu','Quan sát'],[['Giá tải',esc(p?.price||(a.paid?'Có trong bảng trả phí, chưa biết giá':'Chưa rõ'))],['Mua trong app',esc(p?.iap||'Chưa rõ')],['Quảng cáo',esc(p?.ads||'Chưa rõ')],['Thuê bao',p?.subscription?'Mô tả có nhắc đăng ký định kỳ':'Chưa rõ']])}
 <small>${p?'Hồ sơ cửa hàng ngày '+dayText(p.day):'Chưa có hồ sơ cửa hàng đến ngày đang xem.'}</small>
 ${b.day===isoDay()?mrBtn('Cập nhật giá và mô hình','profile',a.ref,'link','RefreshCw'):''}
 <details><summary>Bằng chứng xếp hạng · ${a.signals.length} bảng</summary>${table(['Loại bảng','Danh mục','Hạng','Nguồn'],a.signals.map(x=>[collections[x.collection][0],categoryMap[x.category][0],mrRank(x.rank),esc(b.charts.find(h=>h.id===x.chart)?.source)]))}<small class="evidenceId">${esc(s.chart)}</small></details></section>`;
}
function moneyMonth(){
 const b=detail.money,mode=mr.plan?.model||'Quy tắc có giải thích';
 const chosen=mr.plan?.items||b.portfolio.map((k,i)=>({theme:b.themes.find(t=>t.key===k),test:['Mời người dùng mục tiêu đăng ký thử và ghi nhu cầu.','Quan sát năm người dùng tự hoàn thành tác vụ đầu tiên.','Đưa hai phương án giá cho người vừa dùng thử.'][i]}));
 const buttons=b.modelReady&&chosen.length?mrBtn('Xếp lại bằng AI','ai','','blue','Sparkles')+(mr.plan?mrBtn('Xem theo quy tắc','rules','','soft'):''):'';
 const body=chosen.length?chosen.map(({theme:t,test},i)=>{
  const r=t.refs[0];
  return `<article class="mrPick"><small>Ưu tiên ${i+1} · ${esc(t.label)}</small><h3>${esc(t.name)}</h3><p>${esc(t.promise)}</p><p><b>Thử trong tháng</b> · ${esc(test)} ${esc(t.price)}</p><p><b>Bằng chứng</b> · ${esc(r.title)} · ${storeNames[r.store]} · ${collections[r.collection][0]} / ${categoryMap[r.category][0]} #${r.best} ngày ${dayText(r.bestDay)}.</p><small>${t.count} mã theo kho · ${b.efforts[t.effort].days.join('–')} ngày công dự kiến</small></article>`;
 }).join(''):msg('Chưa có tín hiệu thương mại khớp ngách trong giai đoạn này.');
 return panel('Danh mục thử nghiệm · '+b.day.slice(0,7),`<p>Từ ${dayText(b.from)} đến ${dayText(b.day)} · ${b.monthDays.length} ngày có bảng · ${esc(mode)}.</p>${body}`,buttons)+
 (b.themes.length?panel('Toàn bộ ý tưởng trong tháng',table(['Ý tưởng','Số mã theo kho','Điểm cao nhất','Độ khó'],b.themes.map(t=>[esc(t.name),t.count,t.score,esc(b.efforts[t.effort].label)]))):'');
}
function moneyMethod(){
 const b=detail.money;
 const scopes=[];
 for(const store of ['ios','android'])for(const collection of ['top_paid','top_grossing'])for(const category of ['all','games']){
  const found=b.charts.find(c=>c.store===store&&c.collection===collection&&c.category===category);
  scopes.push([storeNames[store],collections[collection][0],categoryMap[category][0],found?found.used+'/100':'Chưa có',esc(found?.source||'—'),mrBtn('Mở bảng','chart',[store,collection,category].join('|'),'link')]);
 }
 return panel('Độ phủ tại '+countryNames[b.country],table(['Kho','Loại bảng','Danh mục','Vị trí dùng','Nguồn',''],scopes))+
 panel('Cách tính điểm và chi phí',b.rules.map(r=>'<p>'+esc(r)+'</p>').join(''));
}
document.addEventListener('input',e=>{
 if(e.target.id==='mrQuery'){mr.search=e.target.value;mr.limit=18;$('#mrBody').innerHTML=moneyList();}
 if(e.target.id==='mrRate'){
  const input=e.target,v=input.valueAsNumber,out=$('#mrTotal');
  if(input.validity.valid&&Number.isSafeInteger(v)&&v>=1){mr.rate=v;out.textContent=number(v*Number(out.dataset.lo))+' – '+number(v*Number(out.dataset.hi))+' ₫';}
  else out.textContent='Nhập đơn giá hợp lệ để tính chi phí.';
 }
});
document.addEventListener('change',e=>{
 const k=e.target.dataset.field;
 if(!k?.startsWith('mr-'))return;
 mr[k.slice(3)]=e.target.value;mr.ref='';mr.limit=18;render();
});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act^="mr-"]');if(!el||pending||hBusy||!detail.money)return;
 const action=el.dataset.act.slice(3),arg=el.dataset.arg,b=detail.money;
 if(action==='validate'){navigate({page:'validation',day:b.day,niche:arg});return;}
 if(action==='tab'){mr.tab=arg;mr.search='';mr.limit=18;render();return;}
 if(action==='more'||action==='focus'){if(action==='more')mr.limit+=25;else mr.ref=arg;$('#mrBody').innerHTML=moneyList();
  if(action==='focus'&&window.matchMedia('(max-width: 980px)').matches)$('#mrDetail')?.scrollIntoView({block:'start'});return;}
 if(action==='chart'){const [store,collection,category]=arg.split('|');navigate({page:'charts',store,category,collection,day:b.day,app:''});return;}
 const a=b.records.find(x=>x.ref===arg);
 if(action==='rival'&&a){navigate({page:'rivals',store:a.store,app:a.id,day:b.day,collection:a.signals[0].collection,category:a.signals[0].category});return;}
 if(action==='rules'){mr.plan=null;render();return;}
 hWork(async alive=>{
  if(action==='ai'){const plan=await call('money-plan',{day:b.day,mode:'llm'},true);if(alive()){mr.plan=plan;render();}}
  if(action==='profile'&&a){
   await call('rival-capture',{day:b.day,store:a.store,appId:a.id},true);if(!alive())return;
   const refreshed=await call('money',{day:b.day});if(!alive())return;
   detail.money=refreshed;render();toast('Đã đọc lại hồ sơ cửa hàng.');
  }
  if(action==='export'){
   if($('#mrRate')&&!$('#mrRate').reportValidity())return;
   const name='TAKI_Money_Radar_'+b.country+'_'+b.day+'.zip';
   const response=await fetch('/money/'+b.country+'/'+b.day+'.zip?rate='+mr.rate);
   if(!response.ok||!response.headers.get('Content-Type')?.includes('application/zip'))throw Error('Chưa xuất được báo cáo.');
   const blob=await response.blob();if(!alive())return;
   bdDownload(name,blob,'application/zip');
  }
 });
});
