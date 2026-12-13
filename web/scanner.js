let sc={};
const scData=()=>detail.scan;
const scButton=(label,act,arg='',cls='',ic='')=>button(label,'sc-'+act,arg,cls,ic);
const scCountry=code=>countryNames[code]||code;
const scGroup=a=>scData().topics.find(g=>g.store===a.store&&g.key===a.key);
const scBadge=n=>n==null?'—':'#'+n;
const scTag=a=>a.vnRank?'#'+a.vnRank:a.full?'Ngoài 100':'Thiếu bảng';
const scSource=(store,country)=>scData().markets.find(x=>x.country===country&&x.store===store);
const scWhere=a=>sc.country&&a.ranks.some(e=>e[0]===sc.country)?sc.country:a.fast&&sc.tab==='fast'&&sc.mode!=='recent'?a.fast:a.lead;
const scSnapshot=a=>a.ranks.find(x=>x[0]===scWhere(a));
const scItem=ref=>scData().records.find(x=>x.ref===ref);
const scTopics=()=>Array.from(new Map(scData().topics.map(x=>[x.key,x.label]))).sort((a,b)=>a[1].localeCompare(b[1],'vi'));
function scStart(r){
 sc={tab:'top',store:'',topic:'',country:'',search:'',mode:'',limit:14,ref:r.top[0],showMethod:false};
}
function scHeader(dates){
 const r=scData();
 return `<div class="liveHead"><div><h1>Cơ hội quốc tế</h1><span class="statusMsg">TAKI Intelligence · V2.0 ${r?' · '+dayText(r.day)+(r.created?' · Đã lưu '+localized(r.created):' · Bản xem trước'):''}</span></div>
 <div class="filters">${select('day','Ngày dữ liệu',dates,state.day)}
 ${r?.counts.positions?scButton('Báo cáo CEO','report','','blue','Download'):''}</div></div>`;
}
function scView(){
 const r=scData(),c=r.counts;
 const tabs=[['top','Top 100'],['gap','Chênh lệch VN'],['fast','Tăng nhanh'],['niche','Ngách tiềm năng'],['world','32 thị trường'],['ceo','Bản tin CEO']];
 const stats=[['Thị trường đủ hai kho',c.complete+'/32',number(c.positions)+' vị trí đã đối chiếu'],['Chênh lệch với VN',number(c.gaps),number(c.outside)+' ngoài Top 100 VN'],['Mới và tăng nhanh',c.comparable?number(c.fresh):'—',c.comparable?number(c.fast)+' hồ sơ tăng nhanh':'Chưa đủ mốc so sánh'],['Ngách ít tên khớp',number(c.rare),'Tính riêng theo từng kho']];
 return `<div class="scApp"><div class="scBar">${stats.map(([label,value,detail])=>`<div><span>${label}</span><strong>${value}</strong><small>${detail}</small></div>`).join('')}</div>
 <div class="scTabs">${tabs.map(([k,t])=>scButton(t,'tab',k,sc.tab===k?'active':'')).join('')}${scButton('Cách tính','guide','','link','CircleHelp')}</div>
 ${sc.showMethod?panel('Cách đọc kết quả',r.guide.map(s=>'<p>'+esc(s)+'</p>').join('')+'<p>'+r.criteria.map((s,i)=>esc(s)+' '+r.weights[i]).join(' · ')+' điểm tối đa.</p>'):''}
 ${!c.positions&&sc.tab!=='ceo'?msg('Chưa có bảng hợp lệ. Chọn một ngày đã quét hoặc mở Bản tin CEO.'):sc.tab==='world'?scWorld():sc.tab==='ceo'?scCEO():sc.tab==='niche'?scNiches():scBoard()}</div>`;
}
function scBoard(){
 const c=scData().counts;
 const controls=`<div class="scFilters">
 <input id="scSearch" type="search" aria-label="Tìm hồ sơ quốc tế" placeholder="Tên app hoặc nhà phát hành" value="${esc(sc.search)}">
 ${select('sc-store','Kho ứng dụng',[['','Hai kho'],...Object.entries(storeNames)],sc.store)}
 ${select('sc-country','Quốc gia đối chiếu',[['','Mọi nước ngoài VN'],...Object.entries(countryNames).filter(x=>x[0]!=='VN')],sc.country)}
 ${select('sc-topic','Chọn ngách',[['','Tất cả ngách'],...scTopics()],sc.topic)}
 ${sc.tab==='fast'?select('sc-mode','Tuổi ứng dụng',[['','Tất cả app tăng nhanh'],['fresh','Mới và tăng nhanh'],['recent','Ra mắt ≤90 ngày']],sc.mode):
  sc.tab==='gap'?select('sc-mode','Hạng ở Việt Nam',[['','Hai mức chênh lệch'],['outside','Ngoài Top 100'],['lower','Hạng 51–100']],sc.mode):''}</div>`;
 if(sc.tab==='fast'&&!c.comparable&&sc.mode!=='recent')return controls+panel('Chưa có dữ liệu tăng hạng để so sánh',`<p>Đã quan sát ${number(c.foreign)} bảng ngoài Việt Nam. Cần thêm bảng cùng nguồn của ngày liền trước hoặc cách 7 ngày để xác nhận biến động.</p><p>${number(c.active)} hồ sơ có ngày phát hành trong 90 ngày gần đây trên tổng số ${number(c.knownDates)} hồ sơ biết ngày phát hành. Thông tin này chưa chứng minh ứng dụng tăng hạng.</p>`,scButton('Xem app mới phát hành','recent','','soft'));
 const caption=sc.tab==='top'?'Mỗi dòng là một mã ứng dụng trên một kho. Lọc để xếp lại tối đa 100 hồ sơ đủ điều kiện.':sc.tab==='gap'?'Top 20 tại ít nhất hai nước khác và đứng sau hạng 50 ở Việt Nam. Bao gồm cả hồ sơ chưa nhận diện ngách.':sc.mode==='recent'?'Có ngày phát hành trong 90 ngày qua ở ít nhất một nước ngoài Việt Nam. Chưa đủ căn cứ để kết luận tăng hạng chỉ từ ngày phát hành.':'Vào Top 50 và tăng ít nhất 10 bậc trong 1 ngày hoặc 25 bậc trong 7 ngày.';
 return controls+'<p class="scHint">'+caption+'</p><div id="scBody">'+scRanking()+'</div>';
}
function scFiltered(){
 const q=norm(sc.search);
 const rows=scData().records.filter(x=>{
  if(sc.store&&x.store!==sc.store||sc.topic&&sc.topic!==x.key)return false;
  if(sc.search&&!norm([x.name,x.publisher,x.id,x.matchedName].join(' ')).includes(q))return false;
  if(sc.tab==='top'&&!x.eligible||sc.tab==='gap'&&!['outside','lower'].includes(x.gap)||sc.tab==='fast'&&sc.mode!=='recent'&&!x.burst)return false;
  if(sc.mode&&(['recent','fresh'].includes(sc.mode)?!x.recent:sc.mode!==x.gap))return false;
  return !sc.country||x.ranks.some(([k,n,d1,d7])=>k===sc.country&&(sc.tab==='fast'?sc.mode==='recent'||n<=50&&(d1>=10||d7>=25):n<=(sc.tab==='gap'?20:50)));
 });
 return sc.tab==='top'?rows.slice(0,100):rows;
}
function scPic(a){return a.image?`<img class="scPic" loading="lazy" referrerpolicy="no-referrer" src="${esc(a.image)}" alt="">`:`<span class="scPic">${esc(a.name.slice(0,1))}</span>`;}
function scRanking(){
 const items=scFiltered();
 if(!items.length)return panel('Chưa có hồ sơ phù hợp',msg('Đổi thị trường, kho, ngách hoặc kiểm tra độ phủ dữ liệu.'),scButton('Xóa bộ lọc','reset','','soft'));
 const focus=items.find(a=>a.ref===sc.ref)||items[0];sc.ref=focus.ref;
 const list=items.slice(0,sc.limit).map((a,i)=>{
  const [code,n]=scSnapshot(a);
  return `<button class="scRank" data-act="sc-select" data-arg="${esc(a.ref)}" aria-pressed="${focus.ref===a.ref}"><span>${i+1}</span>${scPic(a)}
   <span class="scLabel"><b>${esc(a.name)}</b><small>${storeNames[a.store]} · ${code} #${n} · VN ${scTag(a)}</small></span><strong>${a.score}</strong></button>`;
 }).join('');
 return `<div class="scGrid"><section class="box scSide"><div class="scSideHead"><b>${items.length} hồ sơ</b><span>Điểm / 100</span></div>
 <div class="scList">${list}${items.length>sc.limit?scButton('Xem thêm '+Math.min(20,items.length-sc.limit)+' hồ sơ','more','','link'):''}</div></section>
 <div id="scDetail">${scDetail(focus)}</div></div>`;
}
function scDetail(a){
 const r=scData(),g=scGroup(a),[country,n,d1,d7]=scSnapshot(a);
 const vn=a.vnRank?'#'+a.vnRank:a.full?'Ngoài Top 100':'Chưa đủ bảng';
 const tags=[a.rare?'Ít tên khớp tại VN':'',a.recent?'Ra mắt ≤90 ngày':'',a.burst?'Tăng nhanh':'',a.gap==='outside'?'Ngoài Top 100 VN':''].filter(Boolean);
 const factors=r.criteria.map((s,i)=>`<div class="scFlex"><span>${s}</span><b>${a.factors[i]??'—'} / ${r.weights[i]}</b></div>`).join('');
 const ranks=a.ranks.slice(0,6).map(([code,rank])=>`<div class="scLine"><span>${esc(scCountry(code))}</span><div><i style="width:${101-rank}%"></i></div><b>#${rank}</b></div>`).join('');
 const idea=g?`<div class="scIdea"><small>${icon('Sparkles',16)} Gợi ý cho Việt Nam · ${esc(g.label)}</small><h3>${esc(g.idea)}</h3><p>${esc(g.promise)}</p>
 <p>${g.countries.length} nước khác có app thuộc ngách này trong Top 20. ${g.local==null?'Thiếu Top 100 Việt Nam.':g.local+' tên khớp trong Top 100 Việt Nam cùng kho.'}</p>
 <div class="scActions">${a.eligible?scButton('Tải đặc tả lập trình','spec',a.ref,'blue','Download'):'<small>Chưa có hồ sơ thứ hai để đối chiếu.</small>'}${g.observed?scButton('Tính hiệu quả','cost',a.ref,'soft','ChartNoAxesCombined'):''}</div></div>`:
 '<p class="scHint">Tên ứng dụng chưa khớp danh mục ngách. Cần kiểm tra tác vụ thực trước khi chọn hướng sản phẩm.</p>';
 return `<section class="box scDetail"><div class="scFlex"><div class="scAppName">${scPic(a)}<div><h2>${esc(a.name)}</h2><small>${storeNames[a.store]} · ${esc(a.publisher||a.id)}</small></div></div>
 <div class="scGauge" style="--p:${a.score}%"><strong>${a.score}</strong><small>/ 100</small></div></div>
 <div class="scTags">${tags.map(t=>'<span>'+t+'</span>').join('')}</div>
 <div class="scFacts"><div><small>${scCountry(country)}</small><b>#${n}</b></div><div><small>Việt Nam</small><b>${vn}</b></div><div><small>Top 20 quốc tế</small><b>${a.top20} nước</b></div></div>
 ${sc.tab==='fast'?`<p>${a.release?'Phát hành tại '+esc(scCountry(a.releaseMarket))+' ngày '+dayText(a.release.slice(0,10))+' · ':''}${esc(scCountry(country))} · 1 ngày ${delta(d1)} · 7 ngày ${delta(d7)}</p>`:''}
 <h3>Thị trường có thứ hạng cao nhất</h3>${ranks}
 <details><summary>Đối chiếu ${a.reach} thị trường ngoài Việt Nam</summary>${table(['Nước','Hạng','1 ngày','7 ngày',''],a.ranks.map(([k,rank,one,week])=>[esc(scCountry(k)),'#'+rank,delta(one),delta(week),scButton('Xem hồ sơ','rival',k,'link')]))}</details>
 <details><summary>Điểm và bằng chứng · Độ phủ ${a.known}%</summary><div class="scPoints">${factors}</div>
 <p>${a.match?'Khớp “'+esc(a.match)+'” trong '+esc(a.matchedName)+' ở '+esc(scCountry(a.matchCountry))+'. ':''}${a.release?'Ngày phát hành trên kho tại '+esc(scCountry(a.releaseMarket))+' · '+dayText(a.release.slice(0,10)):'Chưa có ngày phát hành.'}</p>
 <small>${esc(scSource(a.store,country)?.source)} · ${esc(scSource(a.store,country)?.id)}</small></details>
 ${idea}<p class="scHint">Điểm ưu tiên nghiên cứu. Chưa thể kết luận nhu cầu hay doanh thu từ thứ hạng.</p></section>`;
}


function scWorld(){
 const r=scData();
 const cell=(country,store)=>{
  const source=scSource(store,country);
  if(!source.used)return '<span class="scMissing">'+(source.status==='invalid'?'Bảng thiếu vị trí':'Chưa có bảng')+'</span>';
  return `<span class="scChip ${source.used===100?'':'partial'}">${source.used}/100</span> ${esc(source.leader)}<small>${source.d1?'Có mốc 1 ngày':'Thiếu mốc 1 ngày'} · ${source.d7?'Có mốc 7 ngày':'Thiếu mốc 7 ngày'}</small>`;
 };
 return panel('Độ phủ · '+r.counts.complete+'/32 thị trường đủ hai kho',`<p>Ngày ${dayText(r.day)} · Bảng miễn phí tổng hợp. Nhấn tên một thị trường để lọc các hồ sơ nổi bật ở nước đó. Việt Nam là thị trường đối chiếu.</p>`+
 table(['Thị trường','App Store · #1','Google Play · #1','Chênh lệch'],Object.entries(countryNames).map(([code,label])=>{
  const info=r.markets.filter(x=>x.country===code&&x.used);
  const can=code!=='VN'&&info.length>0;
  const comparable=info.filter(m=>scSource(m.store,'VN').used===100);
  return [can?scButton(label,'market',code,'link'):esc(label),cell(code,'ios'),cell(code,'android'),!can||!comparable.length?'—':comparable.reduce((n,m)=>n+m.gaps,0)+' hồ sơ'];
 })));
}
function scNiches(){
 const r=scData(),rare=r.topics.filter(x=>x.rare);
 return panel('Ngách ít tên khớp tại Việt Nam · '+rare.length,`<p>Đếm riêng từng kho. Cần tối đa 3 tên khớp trong Top 100 Việt Nam và ít nhất 2 mã vào Top 20 ở tổng cộng 3 nước khác trở lên. Kiểm tra lại từ khóa địa phương trước khi kết luận.</p>`+
 table(['Ngách và sản phẩm','Kho','Mã Top 20','Số nước','Tên khớp VN',''],r.topics.map(x=>[
 '<b>'+esc(x.label)+'</b><small>'+esc(x.idea)+'</small>',storeNames[x.store],x.leaders,x.countries.length,
 (x.local==null?'Thiếu bảng':x.local)+(x.rare?' <span class="scChip">Nổi bật</span>':''),
 r.records.some(a=>a.eligible&&a.store===x.store&&a.key===x.key)?scButton('Đối chiếu','theme',x.store+'|'+x.key,'soft'):'—'])));
}
function scCEO(){
 const r=scData(),c=r.counts;
 const picks=r.picks.map(ref=>{
  const a=scItem(ref),g=scGroup(a);
  return `<article class="box"><div class="scFlex"><h3>${esc(g.idea)}</h3><span class="scChip">${a.score}/100</span></div><p>${esc(g.promise)}</p>
   <p><b>${esc(a.name)}</b> · ${storeNames[a.store]} · #${a.best} tại ${scCountry(a.lead)} · VN ${scTag(a)}</p>
   <p class="scHint">Thử với 10 người dùng. Mục tiêu là 7 người có thể ${esc(g.goal)}.</p>${scButton('Tải đặc tả lập trình','spec',a.ref,'soft','Download')}</article>`;
 }).join('');
 return `<section class="scExecutive"><small>TAKI APP INTELLIGENCE · ${dayText(r.day)}</small><h2>${number(c.eligible)} hồ sơ đủ điều kiện nghiên cứu</h2>
 <p>${r.top.length} hồ sơ dẫn đầu thuộc ${c.topTopics} ngách. Có ${c.gaps} hồ sơ chênh lệch với Việt Nam trên toàn bộ mẫu, kể cả nhóm chưa phân loại.</p>
 <p>${c.comparable?'Có mốc đối chiếu cho '+c.comparable+'/'+c.foreign+' bảng ngoài Việt Nam.':'Chưa có mốc so sánh tăng hạng cùng nguồn.'}</p>
 ${c.positions?scButton('Tải bản tin và dữ liệu','report','','','Download'):''}</section><div class="scPicks">${picks}</div>`+
 panel('Lịch sử báo cáo',r.archive.length?table(['Ngày dữ liệu','Hai kho','Top','Lưu lúc',''],r.archive.map(x=>[
 dayText(x.day),x.coverage+'/32',x.n,localized(x.created),scButton('Mở bản lưu','open',x.id,'link')])):msg('Chưa có báo cáo đã lưu. Xuất bản tin để lưu dữ liệu của ngày này.'));
}
function scUpdate(keep=false){
 const box=$('#scBody');if(!box)return;
 const pos=keep?$('.scList')?.scrollTop:0;
 box.innerHTML=scRanking();if($('.scList'))$('.scList').scrollTop=pos||0;
}
function scReset(tab='top'){
 sc={...sc,tab,search:'',topic:'',mode:'',country:'',store:'',limit:14,ref:'',showMethod:false};
 failure='';
}
async function scPersist(r){
 if(r.created)return;
 const receipt=await call('scanner-save',{day:r.day,previewId:r.id},true);
 if(receipt.id!==r.id||!receipt.created)throw Error('Không xác nhận được bản tin.');
 r.created=receipt.created;
 r.archive=[{id:r.id,day:r.day,n:r.top.length,created:r.created,coverage:r.counts.complete},...r.archive.filter(x=>x.id!==r.id)];
}
document.addEventListener('input',e=>{
 if(e.target.id==='scSearch'){sc.search=e.target.value;sc.limit=14;sc.ref='';scUpdate();}
});
document.addEventListener('change',e=>{
 const key=e.target.dataset.field;
 if(!key?.startsWith('sc-'))return;
 sc[key.slice(3)]=e.target.value;sc.ref='';sc.limit=14;if(sc.tab==='fast')render();else scUpdate();
});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act^="sc-"]');if(!el||hBusy||pending||!scData())return;
 const act=el.dataset.act.slice(3),arg=el.dataset.arg,r=scData();
 if(act==='tab'||act==='reset'){scReset(act==='tab'?arg:sc.tab);render();return;}
 if(act==='recent'){sc.mode='recent';render();return;}
 if(act==='guide'){sc.showMethod=!sc.showMethod;render();return;}
 if(act==='select'){
  sc.ref=arg;scUpdate(true);if(window.matchMedia('(max-width: 980px)').matches)$('#scDetail')?.scrollIntoView({block:'start'});return;
 }
 if(act==='more'){sc.limit+=20;scUpdate(true);return;}
 if(act==='market'||act==='theme'){
  scReset();if(act==='market')sc.country=arg;else [sc.store,sc.topic]=arg.split('|');
  render();$('.scTabs').scrollIntoView({block:'start'});return;
 }
 if(act==='open'){const x=r.archive.find(t=>t.id===arg);if(x)navigate({page:'scanner',day:x.day,edition:x.id});return;}
 if(act==='cost'){const a=scItem(arg);navigate({page:'business',store:a.store,country:'VN',day:r.day,niche:a.key,app:''});return;}
 if(act==='rival'){const a=scItem(sc.ref);navigate({page:'rivals',country:arg,store:a.store,day:r.day,app:a.id,collection:'top_free',category:'all'});return;}
 if(act==='spec'||act==='report')hWork(async alive=>{
  const before=r.created;
  toast(act==='report'?'Đang chuẩn bị báo cáo…':'Đang tạo đặc tả…');
  await scPersist(r);if(!alive())return;
  if(act==='report'){
   const response=await fetch('/scanner/'+r.id+'.zip');
   if(!response.ok||!response.headers.get('Content-Type')?.includes('application/zip'))throw Error('Chưa thể tải báo cáo, vui lòng thử lại.');
   const blob=await response.blob();if(!alive())return;
   bdDownload('TAKI_CEO_'+r.day+'.zip',blob,'application/zip');toast('Đã xuất bản tin và các bảng đối chiếu.');
  }else{
   const pack=await call('scanner-spec',{day:r.day,edition:r.id,ref:arg},true);if(!alive())return;
   if(pack.ref!==arg||pack.source!==r.id)throw Error('Bộ đặc tả không khớp báo cáo.');
   bdDownload('TAKI_'+pack.key+'_'+r.day+'_'+scItem(arg).store+'_'+scItem(arg).id+'.zip',createBuildZip(pack.files),'application/zip');
   toast('Đã tạo '+pack.metrics.files+' tệp cho '+pack.name+'.');
  }
  if(!before)render();
 });
});

