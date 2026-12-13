
const factoryTabs={ceo:'Tổng quan CEO',radar:'App mới & tăng hạng',forecast:'Ước tính',build:'GitHub & dự án',archive:'Bản tin',local:'Máy Mac'};
const fx={tab:'ceo',topic:'',filter:'all',rows:30,mode:'all',term:'',cost:1500000,scope:'',rate:null};
const fxBtn=(label,action,arg='',style='')=>`<button type="button" class="btn ${style}" data-fx="${action}" data-value="${esc(arg)}">${esc(label)}</button>`;
const fxLabel=a=>storeNames[a.store]+' · #'+a.rank;
const fxDownload=(id,title='Tải ZIP')=>`<a class="btn soft" download href="/factory/${esc(id)}.zip">${esc(title)}</a>`;
function fxBlob(blob,name){
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function fxPublic(url,label){
 return `<a href="${esc(url)}" target="_blank" rel="noreferrer noopener">${esc(label)} ↗</a>`;
}
async function localAction(name,value={}){
 const response=await fetch('/local/'+name,{method:'POST',headers:{'Content-Type':'application/json','X-TAKI-Action':'manage'},body:JSON.stringify(value)});
 if(!response.ok)throw Error((await response.json()).error||'Không đọc được giao dịch trên máy.');
 return name==='download'?response.blob():response.json();
}
async function factoryLoad(){
 const identity=[state.country,state.category,state.collection,state.day].join('/');
 const b=await call('factory');
 if(fx.scope!==identity){
  Object.assign(fx,{scope:identity,topic:'',app:'',rate:null,draft:null,report:null,repos:null,filter:'all',mode:'all',rows:30,term:'',project:null});
 }
 if(!b.local&&fx.tab==='local')fx.tab='ceo';
 if(!b.ideas.some(x=>x.key===fx.topic))fx.topic=b.ideas[0]?.key||'';
 if(!b.radar.apps.some(a=>a.store+'|'+a.id===fx.app)){
  const app=b.radar.apps.find(a=>a.store===state.store)||b.radar.apps[0];
  fx.app=app?app.store+'|'+app.id:'';
 }
 if(b.local)b.system=await localAction('status');
 if(fx.tab==='build'&&fx.topic&&!fx.repos)fx.repos=await call('factory-repos',{key:fx.topic});
 return b;
}
function factoryHeader(){
 const b=detail.factory;
 return `<div class="liveHead"><div><h1>AI App Factory</h1><span class="statusMsg">${b?.local?'Localhost · ':''}${esc(countryNames[state.country])} · ${b?dayText(b.day):'Đang tải dữ liệu'}</span></div>
 <div class="filters">${select('country','Quốc gia',Object.entries(countryNames),state.country)}
 ${select('day','Ngày dữ liệu',[['','Ngày gần nhất'],...(b?.dates||[]).map(r=>[r.day,dayText(r.day)])],state.day)}
 ${fxBtn('Tạo bản tin CEO','save','','blue')}</div></div>`;
}
function factoryView(){
 const b=detail.factory;if(!b)return msg('Đang tổng hợp dữ liệu.');
 const tabs=Object.entries(factoryTabs).filter(([key])=>key!=='local'||b.local);
 const renderTab={ceo:fxCEO,radar:fxRadar,forecast:fxForecast,build:fxBuild,archive:fxArchive,local:fxSettings};
 return `<div class="fx"><div class="fxTabs">${tabs.map(([key,name])=>fxBtn(name,'tab',key,fx.tab===key?'active':'')).join('')}</div>
 <div class="fxStatus" role="status"></div>${renderTab[fx.tab](b)}</div>`;
}
function fxBudget(i){
 return i.days.map(d=>(d*fx.cost/1e6).toLocaleString('vi-VN',{maximumFractionDigits:2})).join('–')+' triệu ₫';
}
document.addEventListener('error',event=>{
 if(event.target.matches?.('.fxApp img'))event.target.hidden=true;
},true);
function fxIdentity(a){
 return `<div class="fxApp">${a.image?'<img width="36" height="36" loading="lazy" alt="" referrerpolicy="no-referrer" src="'+esc(a.image)+'">':''}<div><strong>${esc(a.name)}</strong><small>${esc(a.publisher||'')} · ${esc(fxLabel(a))}</small></div></div>`;
}
function fxIdeas(b){
 let ideas=b.ideas;
 if(fx.mode==='space')ideas=ideas.filter(i=>i.rare);
 if(fx.mode==='proof')ideas=ideas.filter(i=>i.matched>0);
 if(fx.mode==='quick')ideas=ideas.filter(i=>i.days[1]<=8);
 return ideas;
}
function fxCEO(b){
 if(!b.ideas.length)return panel('Chưa có ngách trong ngày này',msg('Cần bảng miễn phí tổng hợp hoặc trò chơi. Chọn một ngày có dữ liệu hoặc cập nhật nguồn.')+
  (b.local?fxBtn('Quét ngay','run','','blue'):fxBtn('Mở nguồn dữ liệu','admin','','blue')));
 const choices=fxIdeas(b),idea=choices.find(x=>x.key===fx.topic)||choices[0];
 const summaries=[['Ngách tìm thấy',b.ideas.length,'Trong các bảng miễn phí'],['Ít đối thủ',b.ideas.filter(i=>i.rare).length,'Hai kho đủ Top 100'],['Có phản ánh liên quan',b.ideas.filter(i=>i.matched).length,'Từ mẫu 1–2 sao'],['Đã có khách trả tiền',b.ideas.some(i=>i.attempts?.tested)?b.ideas.filter(i=>i.attempts?.paid>0).length:'—','Theo kết quả thử MVP']];
 const stats=`<div class="fxStats">${summaries.map(([title,value,note])=>`<div><span>${title}</span><strong>${value}</strong><small>${note}</small></div>`).join('')}</div>`;
 const controls=`<div class="fxRow">${select('fxMode','Lọc ý tưởng',[['all','Tất cả ngách'],['space','Ít đối thủ'],['proof','Có phản ánh'],['quick','MVP ≤ 8 ngày']],fx.mode)}
 <label>Chi phí / ngày (₫) <input id="fxDayCost" type="number" min="0" max="1000000000" value="${fx.cost}"></label></div>`;
 const list=choices.slice(0,fx.rows).map(i=>`<button type="button" class="fxIdea ${idea?.key===i.key?'picked':''}" data-fx="idea" data-value="${i.key}">
 <span><b>${esc(i.label)}</b><small>${i.apps} hồ sơ · ${i.markets} thị trường</small></span><span class="fxScore"><strong>${i.score}</strong><meter min="0" max="100" value="${i.score}"></meter></span></button>`).join('');
 const detail=idea?`<div class="fxLead"><div class="fxRow"><span>${esc(idea.label)}</span><b>${idea.score} / 100 điểm</b></div><h2>${esc(idea.name)}</h2>
 <p>${esc(idea.different)}</p><div class="fxRow"><span>${idea.days.join('–')} ngày công</span><span>${fxBudget(idea)}</span></div></div>
 <div class="fxBody"><h3>Khách hàng dự kiến</h3><p>${esc(idea.audience)}</p>
 <h3>Ứng dụng tham chiếu</h3>${idea.refs.slice(0,3).map(a=>`<a class="fxReference" href="${esc(a.url)}" target="_blank" rel="noreferrer">${fxIdentity(a)}${icon('ExternalLink',15)}</a>`).join('')}
 <div class="fxRow"><span>Thị trường <b>${idea.market}</b></span><span>Bằng chứng MVP <b>${idea.evidence??'—'}</b></span><span>Thương mại <b>${idea.commercial??'—'}</b></span></div>
 <h3>Thử nghiệm đề xuất</h3><p>${esc(idea.action)}</p>${idea.gap?'<p class="fxSub">'+esc(idea.gap)+'</p>':''}
 <div class="fxRow">${fxBtn('Chọn repo & tạo dự án','build',idea.key,'blue')}${fxBtn('Xem đối thủ','peer',idea.refs[0].store+'|'+idea.refs[0].id)}${fxBtn('Kết quả MVP','trial',idea.key)}</div></div>`:msg('Chưa có ý tưởng theo bộ lọc này.');
 return stats+`<div class="fxRow fxBetween"><h2>Ưu tiên phát triển</h2>${controls}</div><div class="fxSplit">
 <section class="box fxList">${list||msg('Chưa có ngách phù hợp.')}</section><section class="box fxPanel">${detail}</section></div>
 <details class="fxNote"><summary>Cách chấm điểm và tính chi phí</summary><p>Điểm ưu tiên gồm 65% điểm ngách theo bảng miễn phí, 25% bằng chứng từ nhận xét và 10% tín hiệu trên bảng có trả phí hoặc doanh thu cao. Phần chưa có bằng chứng đóng góp 0 điểm. Ít đối thủ khi mỗi kho có 1–3 ứng dụng khớp tên trong Top 100 và ít nhất một ứng dụng vào Top 50 ở từng kho. Chi phí là kịch bản cho một người làm bản thử trên một nền tảng, tính theo mức anh nhập.</p></details>`;
}
function fxScope(){
 return `<div class="fxRow">${select('collection','Loại bảng',Object.entries(collections).map(([k,v])=>[k,v[0]]),state.collection)}${select('category','Danh mục',Object.entries(categoryMap).map(([k,v])=>[k,v[0]]),state.category)}</div>`;
}
function fxRadar(b){
 const r=b.radar;
 const search=norm(fx.term);
 const rows=r.apps.filter(a=>(!search||norm(a.name+' '+a.publisher).includes(search))&&
   (fx.filter==='all'||(fx.filter==='rise'&&(a.delta>=10||a.week>=20))||(fx.filter==='fresh'&&a.fresh)||(fx.filter==='enter'&&a.entered)));
 if(fx.filter==='rise')rows.sort((a,b)=>Math.max(b.delta||0,b.week||0)-Math.max(a.delta||0,a.week||0));
 const body=table(['Ứng dụng','Ra mắt','1 ngày','7 ngày','Phân tích'],rows.slice(0,fx.rows).map(a=>[
  fxIdentity(a),dayText(a.released)+(a.fresh?'<small>Trong 30 ngày</small>':a.entered?'<small>Mới vào bảng</small>':''),
  delta(a.delta),delta(a.week),fxBtn('Hồ sơ','peer',a.store+'|'+a.id,'link')+fxBtn('Ước tính','estimate',a.store+'|'+a.id,'link')]));
 const reviews=b.reviews;
 return `<div class="fxRow fxBetween">${fxScope()}<form id="fxFind" class="fxRow"><input type="search" name="term" placeholder="Tên app, nhà phát hành" value="${esc(fx.term)}"><button class="btn">Tìm</button></form></div>
 <div class="fxRow">${[['all','Tất cả · '+r.apps.length],['fresh','Ra mắt 30 ngày · '+(r.dated?r.newReleases:'—')],['rise','Tăng nhanh · '+(r.apps.some(a=>a.delta!=null||a.week!=null)?r.rising:'—')],['enter','Mới vào bảng']].map(([k,v])=>fxBtn(v,'filter',k,k===fx.filter?'blue':'')).join('')}</div>
 ${panel('Thứ hạng theo ứng dụng','<p>'+r.dated+'/'+r.apps.length+' hồ sơ có ngày phát hành. '+r.compared+' hồ sơ so được với hôm trước. Tăng nhanh khi tăng ít nhất 10 bậc sau một ngày hoặc 20 bậc sau 7 ngày. Ngày ra mắt căn cứ theo dữ liệu của kho.</p>'+(fx.filter==='fresh'&&!r.dated?msg('Nguồn chưa cung cấp ngày phát hành trong mẫu này.'):fx.filter==='rise'&&!r.apps.some(a=>a.delta!=null||a.week!=null)?msg('Chưa có mốc cùng nguồn để tính biến động.'):body)+(rows.length>fx.rows?fxBtn('Xem thêm','more'):'')+r.heads.map(h=>'<small>'+esc(storeNames[h.store]+' · '+h.source+' · '+h.id)+'</small>').join(''))}
 ${panel('Nhà phát hành có nhiều ứng dụng',table(['Tên','Kho','Trong Top 50','Ứng dụng chung bảng'],r.publishers.map(g=>[esc(g.name),storeNames[g.store],g.top,g.apps.map(a=>fxPublic(a.url,'#'+a.rank+' '+a.name)).join('<br>')])))}
 ${panel('Nhu cầu từ nhận xét','<p>'+reviews.sampled+'/'+reviews.available+' hồ sơ có mẫu. Trong '+number(reviews.total)+' nhận xét có ngày hợp lệ, '+number(reviews.low)+' nhận xét ở mức 1–2 sao.</p>'+
 table(['Vấn đề','Lượt','App','Nhà phát hành','Dẫn chứng'],reviews.topics.map(t=>[esc(t.label),t.count,t.apps,t.publishers,'<details><summary>Xem phản ánh</summary>'+t.examples.map(e=>'<p>'+esc(e.text)+'</p>'+fxPublic(e.url,e.title+' · '+e.stars+' sao')).join('')+'</details>'])),fxBtn('Duyệt nhận xét','reviews','','soft'))}`;
}


function fxMeasure(value){
 return value==null?'—':value.toLocaleString('vi-VN',{maximumFractionDigits:2});
}
function fxProjection(r){
 if(!r)return '';
 const rows=[];
 for(const [key,title] of [['downloads','Lượt tải'],['revenue','Doanh thu · '+r.currency]]){
  for(const [k,period] of [['daily','Ngày '+dayText(r.latest.day)],['observed',r.days+' ngày có hạng'],['month','Quy đổi 30 ngày']]){
   const v=r[key][k];
   if(!v)continue;
   rows.push([title,period,fxMeasure(v.point),fxMeasure(v.low)+' – '+fxMeasure(v.high),v.interval?fxMeasure(v.interval.low)+' – '+fxMeasure(v.interval.high):'Cần ≥ 6 mốc',v.n]);
  }
 }
 const observed=table(['Kỳ','Chỉ số','Giá trị','Phương pháp','Nguồn'],r.providers.map(p=>[p.period,p.metric==='downloads'?'Lượt tải':'Doanh thu '+esc(p.currency),fxMeasure(p.point)+'<small>'+fxMeasure(p.low)+' – '+fxMeasure(p.high)+'</small>',esc(p.method),fxPublic(p.source_url,p.provider)]));
 return panel(r.title+' · '+storeNames[r.scope.store]+' · '+r.scope.country+' · '+collections[r.scope.collection][0]+' · '+categoryMap[r.scope.category][0],
 `<p>${dayText(r.from)} – ${dayText(r.day)} · Có hạng trong ${r.days}/30 ngày · Mốc cuối #${r.latest.rank} · ${esc(r.source)}</p>`+
 (rows.length?table(['Chỉ số','Thời gian','Trung vị','Khoảng mẫu','Khoảng tin cậy ≥ 95%','Mốc'],rows):msg('Chưa có mốc tương ứng. Nhập báo cáo tại App của tôi hoặc thêm app tham chiếu.'))+
 '<details><summary>Giả định của mô hình</summary><p>Với từng mốc, lấy số liệu ngày nhân (hạng tham chiếu / hạng mục tiêu) lũy thừa '+r.exponent+'. Quy đổi tháng dùng trung bình các ngày có hạng nhân 30. Khoảng tin cậy tính cho trung vị bằng kiểm định dấu nhị thức khi có ít nhất sáu app độc lập và đại diện. Sai lệch chọn mẫu và sai số mô hình có thể lớn hơn khoảng này.</p></details>'+
 (r.providers.length?'<h3>Đối chiếu số liệu theo tháng từ nguồn đã nhập</h3>'+observed:'')+
 '<details><summary>Thứ hạng đã dùng</summary>'+table(['Ngày','Hạng','Mã bằng chứng'],r.history.map(h=>[dayText(h.day),h.rank,esc(h.id)]))+'</details>',fxBtn('Xuất JSON','rateFile','','soft'));
}
function fxForecast(b){
 const entries=b.radar.apps.map(a=>[a.store+'|'+a.id,fxLabel(a)+' · '+a.name]);
 const controls=fxScope()+select('fxApp','Ứng dụng cần ước tính',entries,fx.app);
 const draft=fx.draft?.target===fx.app&&fx.draft?.scope===fx.scope?fx.draft:{};
 const form=`<form id="fxForecast" class="fxForm">
 <div class="fxRow"><label>Tiền tệ<input required name="currency" maxlength="3" pattern="[a-zA-Z]{3}" value="${esc(draft.currency||'VND')}"></label>
 <label>Hệ số hạng<input required name="exponent" type="number" min="0.1" max="2" step="0.05" value="${esc(draft.exponent||1)}"></label></div>
 <label>Nguồn mốc tham chiếu<input name="source" maxlength="200" value="${esc(draft.source||'')}" placeholder="Tên báo cáo, kỳ và nguồn"></label>
 <label>Mã app, thứ hạng, lượt tải/ngày, doanh thu/ngày<textarea rows="4" name="anchors" placeholder="Mỗi dòng một app cùng kho, cùng bảng, thị trường và kỳ. Để trống chỉ số chưa biết.">${esc(draft.anchors||'')}</textarea></label>
 <small>Để trống các mốc để dùng báo cáo đã nhập ở App của tôi. Với Apple, khoản thu là tiền nhà phát triển nhận. Dùng dấu phẩy ngăn cột và dấu chấm cho phần thập phân.</small>
 <div class="fxRow"><button class="btn blue">Tính kịch bản</button><button class="btn" value="save">Tính và lưu</button>${fxBtn('App của tôi','owned','','link')}</div>
 </form>`;
 return controls+(entries.length?panel('Hiệu chỉnh theo dữ liệu tham chiếu',form):msg('Chưa có bảng. Chọn loại bảng hoặc quốc gia khác.'))+
 fxProjection(fx.rate)+panel('Kịch bản đã lưu',table(['Ứng dụng','Kho','Đến ngày',''],b.estimates.map(s=>[esc(s.title),storeNames[s.store],dayText(s.day),fxBtn('Mở','savedRate',s.id,'link')])));
}
function fxBuild(b){
 const chosen=b.ideas.find(i=>i.key===fx.topic);
 const repo=fx.repos;
 const history=panel('Dự án đã tạo',table(['Tên','Ngày bằng chứng','Thời điểm lưu','Bàn giao'],b.projects.map(p=>[esc(p.title),dayText(p.day),localized(p.created),fxDownload(p.id)])));
 if(!chosen)return msg('Chưa có ý tưởng trong ngày này.')+history;
 const repoRows=(repo?.rows||[]).map(r=>[
  r.status==='candidate'?`<input type="checkbox" name="selected" value="${esc(r.name)}" aria-label="Chọn ${esc(r.name)}">`:'—',
  fxPublic(r.url,r.name)+'<small>'+esc(r.origin)+' · '+number(r.stars)+' sao</small>',
  fxPublic(r.licenseURL,r.license),dayText(r.date),
  '<details><summary>'+({candidate:'Có thể xem xét',unknown:'Chưa rõ',review:'Cần đối chiếu'})[r.status]+'</summary>'+esc(r.reason)+' Dữ liệu '+dayText(r.captured)+'.</details>'
 ]);
 return `<div class="fxRow">${select('fxIdea','Ý tưởng',b.ideas.map(i=>[i.key,i.name+' · '+i.label]),fx.topic)}
 ${fxBtn('Mở AI App Builder','builder',fx.topic,'soft')}</div>
 ${panel(chosen.name,'<p>'+esc(chosen.different)+'</p><p><strong>Mục tiêu</strong> · '+esc(chosen.goal)+'</p>')}
 <section class="box fxBody"><h2>Thư viện từ GitHub</h2>
 <form class="fxRow" id="fxSearch"><input name="term" value="${esc(repo?.query||'')}" maxlength="80" required aria-label="Từ khóa GitHub"><button class="btn blue">Tìm trên GitHub</button>${fxBtn('Theo ngách','repos')}</form>
 ${repo?.warning?'<p class="diag">'+esc(repo.warning)+'</p>':''}
 <p class="fxSub">${repo?.fetched?'Tra cứu lúc '+localized(repo.fetched)+'. ':'Dùng danh mục lưu trên máy. '}Mã SPDX từ GitHub dùng để sàng lọc. Kiểm tra LICENSE, phiên bản, phụ thuộc và tài sản trước khi tích hợp.</p>
 <form id="fxProject" class="fxForm">${table(['Chọn','Repository','Giấy phép','Cập nhật','Kiểm tra'],repoRows)}
 <div class="fxRow"><label>Tên sản phẩm<input name="name" maxlength="90" value="${esc(chosen.name)}" required></label>
 <label>Nền tảng<select name="platform"><option value="mobile">iOS và Android</option><option value="web">Web / PWA</option><option value="both">Web và mobile</option></select></label>
 <button class="btn blue">Tạo bộ dự án Codex</button></div></form>
 ${fx.project?'<div class="fxRow"><strong>'+esc(fx.project.title)+' · '+fx.project.files+' tệp</strong>'+fxDownload(fx.project.id,'Tải dự án')+'</div>':''}</section>${history}`;
}
function fxArchive(b){
 const edition=fx.report;
 const controls=`<div class="fxRow">${fxBtn('Lập bản tin theo điểm','save','','blue')}${b.ai?fxBtn('Xếp ưu tiên bằng '+b.ai,'save','ai','soft'):''}
 <label><input type="checkbox" id="fxSearchAll"> Tìm thêm repo trên GitHub</label></div>`;
 const body=edition?`<div class="fxRow"><b>${dayText(edition.day)} · ${esc(edition.model)} · ${edition.items.length} ý tưởng</b>
 ${fxBtn('Tải báo cáo Markdown','md')}${b.telegram?fxBtn('Gửi Telegram','telegram'):''}</div>
 ${edition.warning?'<p class="diag">'+esc(edition.warning)+'</p>':''}
 ${edition.items.map(i=>panel(i.name,'<p>'+esc(i.different)+'</p><p>'+esc(i.test)+'</p><p>'+i.score+'/100 điểm · '+i.days.join('–')+' ngày · '+fxBudget(i)+'</p>'+
 (i.searchWarning?'<small>'+esc(i.searchWarning)+'</small>':'')+i.repositories.map(r=>fxPublic(r.url,r.name)+' · '+esc(r.license)).join(' / '),fxBtn('Tạo dự án','build',i.key,'soft'))).join('')}`:'';
 return controls+panel('Lịch sử bản tin',table(['Ngày','Tạo lúc',''],b.archive.map(a=>[dayText(a.day),localized(a.created),fxBtn('Đọc bản tin','report',a.id,'link')])))+body;
}
function fxSettings(b){
 const s=b.system;
 if(!s)return msg('Chỉ có trong phiên bản localhost.');
 const option=(key,title)=>`<label><input type="checkbox" data-option="${key}" ${s[key]?'checked':''}> ${esc(title)}</label>`;
 const progress=s.progress?`<p role="status">${esc(s.progress.stage)} · ${s.progress.observed}/${s.progress.scheduled} bảng · ${s.progress.errors.length} lỗi</p>`:'';
 const rows=s.history.map(r=>[dayText(r.day),esc(r.stage),r.observed+'/'+r.scheduled,r.aso,r.reviews,r.errors.length?'<details><summary>'+r.errors.length+' lỗi</summary>'+r.errors.map(esc).join('<br>')+'</details>':'—']);
 return panel('Thu thập và tạo báo cáo hằng ngày',
 `<div class="fxForm">${option('enabled','Quét lúc 04:30 giờ Việt Nam hoặc bù khi mở máy chủ sau giờ quét')}
 ${option('search','Tự tìm repo GitHub cho các ngách trong bản tin')}
 ${s.aiReady?option('agent','Dùng AI xếp thứ tự thử nghiệm'):''}
 ${s.telegramReady?option('telegram','Tự gửi bản tin mỗi ngày qua Telegram'):''}
 <div class="fxRow">${fxBtn('Quét ngay','run','','blue')}${fxBtn('Làm mới','refresh')}${fxBtn('Đổi lịch từng bảng','admin','','link')}</div>
 ${progress}${table(['Ngày','Trạng thái','Bảng','ASO','Mẫu nhận xét','Chi tiết'],rows)}</div>`)+
 panel('AI trên máy',`<p>${esc(b.ai||'Quy tắc chấm điểm')} · Chọn mô hình đã tải trong Ollama để lập bản tin.</p>
 <div class="fxRow">${fxBtn('Tìm mô hình Ollama','models')}${fx.models?select('fxModel','Mô hình Ollama',[['','Tắt Ollama'],...fx.models.map(x=>[x,x])],s.model||''):''}</div>`)+
 panel('Dữ liệu và sao lưu',`<p class="fxPath">${esc(s.folder)}</p>
 ${['1.9','2.5'].includes(s.migration.from)?'<p>Đã sao chép dữ liệu từ '+esc(s.migration.from)+'</p>':''}
 <p>Mỗi lượt quét tự động tạo bản sao đầy đủ. Giữ 7 bản gần nhất. Tệp đồng bộ chỉ gồm bảng xếp hạng của một ngày. Các bản ghi trùng sẽ được bỏ qua.</p>
 <div class="fxRow">${fxBtn('Sao lưu ngay','backup','','blue')}${fxBtn('Xuất bảng ngày '+dayText(b.day),'export')}
 <label class="btn">Nhập bảng từ máy khác<input hidden id="fxImport" type="file" accept=".json"></label></div>
 ${table(['Bản sao SQLite',''],s.backups.map(n=>[esc(n),fxBtn('Tải về','download',n,'link')]))}`)+
 `<div class="fxRow">${fxBtn('Dừng máy chủ','stop')}</div>`;
}


function fxMarkdown(report){
 const lines=['# TAKI · '+report.country+' · '+report.day,'','Xếp ưu tiên bằng '+report.model+'. Mức ngày công '+number(fx.cost)+' VND.'];
 for(const [index,i] of report.items.entries()){
  lines.push('','## '+(index+1)+'. '+i.name,'',i.different,'',i.score+'/100 · '+i.days.join('–')+' ngày công · '+fxBudget(i),
   i.audience,i.test,i.price,'','### Đối thủ','',...i.refs.map(a=>'- '+a.name.replace(/[\r\n]/g,' ')+' · '+fxLabel(a)+' · '+a.url+' · '+a.chart),
   '','### Repo cần kiểm tra','',...i.repositories.map(r=>'- '+r.url+' · '+r.license+' · '+r.reason));
 }
 return lines.join('\n');
}
let fxBusy=false;
async function fxWork(fn){
 if(fxBusy)return;
 fxBusy=true;
 const box=$('.fxStatus');
 if(box)box.textContent='Đang xử lý…';
 try{
  await fn();
  if(box?.isConnected)box.textContent='';
 }catch(error){
  const target=$('.fxStatus');
  if(target){target.textContent=error.message;target.scrollIntoView({block:'nearest'});}
  else toast(error.message);
 }finally{fxBusy=false;}
}
async function fxOpenProject(key){
 fx.tab='build';fx.topic=key;fx.project=null;fx.repos=null;window.scrollTo(0,0);
 fx.repos=await call('factory-repos',{key});
 render();
}
document.addEventListener('click',event=>{
 const target=event.target.closest('[data-fx]');
 if(!target||state.page!=='factory')return;
 const a=target.dataset.fx,value=target.dataset.value,b=detail.factory;
 if(!b)return;
 fxWork(async()=>{
  if(a==='tab'){
   fx.tab=value;
   if(value==='build'&&fx.topic)return fxOpenProject(fx.topic);
   if(value==='local'||value==='archive')return load();
  }
  if(a==='idea')fx.topic=value;
  if(a==='filter'){fx.filter=value;fx.rows=30;}
  if(a==='more')fx.rows+=40;
  if(a==='peer'){
   const [store,app]=value.split('|');
   const niche=fx.tab==='ceo'?b.ideas.find(x=>x.refs.some(r=>r.id===app&&r.store===store)):null;
   return navigate({page:'apps',store,app,day:b.day,category:niche?.category||state.category,collection:niche?'top_free':state.collection});
  }
  if(a==='trial')return navigate({page:'experiments',niche:value,day:b.day});
  if(a==='builder')return navigate({page:'builder',niche:value,day:b.day,collection:'top_free'});
  if(['admin','owned'].includes(a))return navigate({page:a,day:'',app:''});
  if(a==='reviews')return navigate({page:'reviewaudit',day:b.day});
  if(a==='estimate'){fx.app=value;fx.tab='forecast';fx.rate=null;}
  if(a==='savedRate'){
   const saved=await call('factory-estimate',{id:value});
   const target=saved.scope.store+'|'+saved.appId;
   const compatible=saved.scope.collection===state.collection&&saved.scope.category===state.category&&b.day===saved.day;
   if(compatible&&b.radar.apps.some(app=>app.store+'|'+app.id===target))fx.app=target;
   fx.rate=saved;
  }
  if(a==='rateFile')return fxBlob(new Blob([JSON.stringify(fx.rate,null,2)],{type:'application/json'}),'TAKI_'+fx.rate.appId+'_'+fx.rate.day+'.json');
  if(a==='repos'||a==='build'){
   if(a==='build'&&fx.tab==='archive'&&fx.report.day!==b.day){
    fx.tab='build';fx.topic=value;fx.repos=null;
    return navigate({page:'factory',day:fx.report.day});
   }
   return fxOpenProject(value||fx.topic);
  }
  if(a==='save'){
   const search=!!$('#fxSearchAll')?.checked;
   fx.report=await call('factory-save',{day:b.day,agent:value==='ai',search},true);
   fx.tab='archive';return load();
  }
  if(a==='report')fx.report=await call('factory-report',{id:value});
  if(a==='md')return fxBlob(new Blob([fxMarkdown(fx.report)],{type:'text/markdown;charset=utf-8'}),'TAKI_CEO_'+fx.report.country+'_'+fx.report.day+'.md');
  if(a==='telegram'){
   if(!confirm('Gửi bản tin '+fx.report.day+' tới nhóm Telegram đã cấu hình?'))return;
   await call('factory-send',{id:fx.report.id},true);return toast('Đã gửi bản tin.');
  }
  if(a==='models'){fx.models=(await localAction('models')).names;if(!fx.models.length)toast('Chưa có mô hình trong Ollama.');}
  if(a==='refresh')return load();
  if(a==='backup'||a==='run'){
   fx.tab='local';
   await localAction(a);toast(a==='run'?'Đã bắt đầu quét.':'Đã sao lưu dữ liệu.');return load();
  }
  if(a==='download')return fxBlob(await localAction('download',{name:value}),value);
  if(a==='export'){
   const rows=await localAction('export',{day:b.day});
   return fxBlob(new Blob([JSON.stringify(rows)],{type:'application/json'}),'TAKI_bang_'+b.day+'.json');
  }
  if(a==='stop'){
   if(!confirm('Dừng máy chủ trên máy này? Có thể mở lại từ ứng dụng TAKI 3.0.1.'))return;
   const response=await fetch('/local/stop',{method:'POST',headers:{'X-TAKI-Action':'stop'}});
   if(!response.ok)throw Error('Chưa xác nhận dừng máy chủ.');
   document.body.innerHTML='<main><h1>Đã dừng TAKI 3.0.1</h1><p>Đóng thẻ này và mở lại ứng dụng khi cần.</p></main>';return;
  }
  render();
  if(['tab','estimate','savedRate','report'].includes(a))window.scrollTo(0,0);
 });
});
document.addEventListener('change',event=>{
 const el=event.target,key=el.dataset.field,value=el.value;
 if(state.page!=='factory'||!detail.factory)return;
 if(key==='fxMode'){fx.mode=value;render();}
 if(key==='fxIdea')fxWork(()=>fxOpenProject(value));
 if(key==='fxApp'){fx.app=value;fx.rate=null;render();}
 if(el.id==='fxDayCost'){
  if(!el.checkValidity()||!value){el.reportValidity();return;}
  fx.cost=Number(value);render();
 }
 if(el.id==='fxImport'&&el.files?.length)fxWork(async()=>{
  const file=el.files[0];
  if(file.size>32000000)throw Error('Tệp vượt 32 MB.');
  const result=await localAction('import',JSON.parse(await file.text()));
  await load();toast('Đã thêm '+result.added+' bảng, bỏ qua '+result.skipped+' bảng trùng.');
 });
 if(key==='fxModel'||el.dataset.option)fxWork(async()=>{
  await localAction('options',key==='fxModel'?{model:value}:{[el.dataset.option]:el.checked});
  await load();toast('Đã cập nhật.');
 });
});
document.addEventListener('submit',event=>{
 const form=event.target;
 if(!['fxFind','fxSearch','fxProject','fxForecast'].includes(form.id))return;
 event.preventDefault();
 const fields=new FormData(form),values=Object.fromEntries(fields),b=detail.factory;
 fxWork(async()=>{
  if(form.id==='fxFind'){fx.term=values.term;fx.rows=30;}
  if(form.id==='fxSearch'){
   fx.repos=await call('factory-search',{key:fx.topic,term:values.term},true);fx.project=null;
  }
  if(form.id==='fxProject'){
   fx.project=await call('factory-project',{day:b.day,key:fx.topic,platform:values.platform,name:values.name,term:fx.repos.query,repositories:fields.getAll('selected')},true);
   await load();toast('Đã lưu '+fx.project.files+' tệp bàn giao.');return;
  }
  if(form.id==='fxForecast'){
   const [store,appId]=fx.app.split('|');
   const anchors=values.anchors.trim()?values.anchors.trim().split(/\r?\n/).map((line,n)=>{
    const tokens=line.split(',').map(x=>x.trim());
    if(tokens.length<3||tokens.length>4||!tokens[0]||!tokens[1])throw Error('Kiểm tra cấu trúc dòng '+(n+1)+'.');
    const [id,rank,downloads,revenue]=tokens;
    if([rank,downloads,revenue].some(x=>x&&!Number.isFinite(Number(x))))throw Error('Giá trị không hợp lệ ở dòng '+(n+1)+'.');
    return {appId:id,rank:Number(rank),downloads:downloads?Number(downloads):null,revenue:revenue?Number(revenue):null};
   }):[];
   fx.draft={...values,target:fx.app,scope:fx.scope};
   fx.rate=await call('factory-forecast',{...values,day:b.day,store,appId,exponent:Number(values.exponent),anchors,save:event.submitter?.value==='save'},true);
   if(fx.rate.id){await load();toast('Đã lưu kịch bản.');return;}
  }
  render();
 });
});

