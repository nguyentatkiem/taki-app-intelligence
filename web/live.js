'use strict';
const pages=[
 ['overview','Tổng quan thị trường','LayoutDashboard'],['charts','Bảng xếp hạng','Trophy'],['trends','Xu hướng','TrendingUp'],
 ['apps','Hồ sơ ứng dụng','AppWindow'],['compare','So sánh đối thủ','Layers2'],['publishers','Nhà phát hành','Building2'],
 ['keywords','Từ khóa ASO','KeyRound'],['reviews','Phân tích đánh giá','MessagesSquare'],['watches','Theo dõi & cảnh báo','Bookmark'],
 ['opportunities','Cơ hội sản phẩm','Lightbulb'],['reports','Bản tin & báo cáo','Newspaper'],['admin','Nguồn & vận hành','Settings2'],['global','Thị trường quốc tế','Globe2'],['assistant','Trợ lý AI','Sparkles'],['discover','Tìm trên cửa hàng','Search'],['hunter','Săn cơ hội','Radar'],['niches','Ngách & ý tưởng','Layers'],['rivals','Hồ sơ đối thủ','ScanSearch'],['builder','AI App Builder','WandSparkles'],['business','Hiệu quả kinh doanh','ChartNoAxesCombined'],['scanner','Cơ hội quốc tế','Globe2'],['money','AI Money Radar','Radar'],['validation','Kiểm chứng nhu cầu','ScanSearch'],
 ['aso','Chiến dịch từ khóa','KeyRound'],['studio','Theo dõi studio','Building2'],
 ['competitive','Quảng cáo & doanh thu','Layers2'],['owned','App của tôi','AppWindow'],
 ['visibility','Hiện diện trên AI','Sparkles'],
 ['healthdata','Độ phủ dữ liệu','Globe2'],['reviewaudit','Duyệt nhận xét','MessagesSquare'],
 ['products','Hồ sơ hai cửa hàng','Layers2'],['experiments','Kết quả thử MVP','Lightbulb'],
 ['factory','AI App Factory','Sparkles']
];
const countryNames=Object.fromEntries(Object.entries(regions).map(([id,entry])=>[id,entry[0]])),storeNames={ios:'App Store',android:'Google Play'};
const $=selector=>document.querySelector(selector);
const esc=text=>String(text??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(name,n=17)=>`<svg class="ico" aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]||''}</svg>`;
const button=(label,action,arg='',cls='',symbol='')=>`<button class="btn ${cls}" type="button" data-act="${action}" data-arg="${esc(arg)}">${symbol?icon(symbol):''}${esc(label)}</button>`;
const select=(key,label,choices,current)=>`<label class="select"><select aria-label="${label}" data-field="${key}">${choices.map(([v,s])=>`<option value="${esc(v)}" ${v===current?'selected':''}>${esc(s)}</option>`).join('')}</select>${icon('ChevronDown',14)}</label>`;
const heading=(title,actions='')=>`<div class="head"><h2>${esc(title)}</h2><div class="row">${actions}</div></div>`;
const panel=(title,body,actions='',cls='')=>`<section class="box ${cls}">${heading(title,actions)}${body}</section>`;
const msg=text=>`<p class="empty">${esc(text)}</p>`;
const localized=value=>value?new Date(value).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'}):'—';
const dayText=day=>day?day.split('-').reverse().join('/'):'—';
const number=value=>value==null?'—':Number(value).toLocaleString('vi-VN');
const delta=n=>n==null?'<span class="rankNone">—</span>':n===0?'<span class="rankNone">0</span>':`<span class="diff ${n>0?'pos':'neg'}">${icon(n>0?'ArrowUp':'ArrowDown',13)}${Math.abs(n)}</span>`;
const table=(headers,rows)=>rows.length?`<div class="table-wrap"><table><thead><tr>${headers.map(h=>'<th>'+esc(h)+'</th>').join('')}</tr></thead><tbody>${rows.map(cells=>'<tr>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`:msg('Không có bản ghi phù hợp trong phạm vi này.');
const identity=app=>`<button class="rowTitle" data-act="app" data-arg="${esc(app.id)}"><span class="appArt">${app.image?'<img loading="lazy" referrerpolicy="no-referrer" alt="" src="'+esc(app.image)+'">':esc((app.name||'A').slice(0,1))}</span><span><b>${esc(app.name)}</b><small>${esc(app.publisher||app.id)}</small></span></button>`;
const norm=s=>String(s||'').trim().toLocaleLowerCase('vi').normalize('NFC');
const isoDay=()=>new Date(Date.now()+7*3600e3).toISOString().slice(0,10);
let data,detail={},pending=false,failure='',query='',signal='all',publisher='',selected=[],keyword='',sort='rank',perPage=20,ticket=0,toastTimer,scopeSignature='';
function params(){
 const p=new URLSearchParams(location.hash.slice(1));
 return {edition:p.get('e')||'',niche:p.get('n')||'',pack:p.get('b')||'',category:Object.hasOwn(categoryMap,p.get('g'))?p.get('g'):'all',collection:Object.hasOwn(collections,p.get('l'))?p.get('l'):'top_free',store:Object.hasOwn(storeNames,p.get('s'))?p.get('s'):'ios',country:Object.hasOwn(countryNames,p.get('c'))?p.get('c'):'VN',day:p.get('d')||'',page:pages.some(x=>x[0]===p.get('p'))?p.get('p'):'factory',app:p.get('a')||''};
}
let state=params();
function navigate(over={},replace=false){
 const next={...state,...over},p=new URLSearchParams({p:next.page,s:next.store,c:next.country,g:next.category,l:next.collection});
 if(next.page==='scanner'&&over.edition)p.set('e',over.edition);
 if(['business','validation','experiments','reviewaudit'].includes(next.page)&&over.niche)p.set('n',over.niche);
 if(next.page==='builder'){
  if(over.niche)p.set('n',over.niche);
  if(over.pack)p.set('b',over.pack);
 }
 if(next.app)p.set('a',next.app);if(next.day)p.set('d',next.day);
 history[replace?'replaceState':'pushState'](null,'','#'+p);document.body.classList.remove('openNav');
 load();window.scrollTo(0,0);
}
async function call(endpoint,args={},write=false){
 const values={store:state.store,country:state.country,category:state.category,collection:state.collection,...(state.day?{day:state.day}:{}),...args};
 const url=write?'/api/'+endpoint:'/api/query';
 const payloadBody=write?values:{...values,resource:endpoint};
 const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payloadBody)});let payload;
 try{payload=await response.json()}catch{throw Error('Phiên truy cập đã hết hạn hoặc máy chủ chưa sẵn sàng.');}
 if(!response.ok)throw Object.assign(Error(payload.error||'Máy chủ trả HTTP '+response.status+'.'),{status:response.status});
 return payload;
}
const activeApp=()=>data?.rows.find(a=>a.id===state.app)||detail.outside||data?.rows[0];
const watched=id=>data?.watches.find(w=>w.app_id===id);
async function load(){
 const seq=++ticket;state=params();const key=[state.store,state.country,state.collection,state.category,state.day].join('/');
 const nextDetail={};
 if(key!==scopeSignature){selected=[];publisher='';query='';keyword='';signal='all';discovery=null;thread=[];scopeSignature=key;}
 detail={};data=null;failure='';render();
 try{
    const extraLoaders={
      factory:factoryLoad,
      healthdata:()=>call('coverage-health',healthDataParams()),
      reviewaudit:()=>call('review-audit',auditParams()),
      products:()=>productsLoad(), experiments:()=>call('experiments',experimentParams()),
      aso:()=>call('aso-board',asoParams()),
      studio:()=>call('studio'),
      competitive:()=>call('competitive-board',{appId:state.app||''}),
      owned:()=>ownedLoad(), visibility:()=>call('visibility',visibilityParams())
    };
    if(Object.hasOwn(extraLoaders,state.page)){
      const page=state.page,board=await extraLoaders[page]();
      if(seq!==ticket)return;
      detail={[page]:board};data={dates:[],rows:[],chart:null};render();return;
    }
    if(state.page==='validation'){
     const validation=await call('validation');if(seq!==ticket)return;
     detail={validation};data={dates:validation.dates,rows:[],chart:null};
     val={tab:state.niche?'evidence':'week',key:state.niche||validation.picks[0]?.key,offset:0};render();return;
    }
    if(state.page==='money'){
     const money=await call('money');
     if(seq!==ticket)return;
     detail={money};data={dates:money.dates,rows:[],chart:null};moneyStart(money);render();return;
    }
    if(state.page==='scanner'){
     const scan=await call('scanner',{edition:state.edition||undefined});
     if(seq!==ticket)return;
     detail={scan};data={dates:scan.dates,rows:[],chart:null};scStart(scan);render();return;
    }
    if(state.page==='business'){
     const [business,history]=await Promise.all([call('business'),call('business-history')]);
     if(seq!==ticket)return;
     detail={business,history:history.items};data={dates:business.dates,rows:[],chart:null};
     biStart(business);render();return;
    }
    if(state.page==='builder'){
     const {niche,pack}=state;
     const catalogQuery=call('builder',{key:niche||undefined}).catch(async err=>{
      if(!niche||err.status!==404||seq!==ticket)throw err;
      const fallback=await call('builder');
      return {...fallback,missingNiche:true};
     });
     const [catalog,archive,saved]=await Promise.all([catalogQuery,call('builder-history'),pack?call('builder-history',{packId:pack}):null]);
     if(seq!==ticket)return;
     detail={catalog,archive:archive.items};data={dates:catalog.dates,rows:[],chart:null};
     startBuilder(catalog,saved);render();return;
    }
    if(state.page==='niches'){
     const result=await call('niches');if(seq!==ticket)return;
     detail={niches:result};data={dates:result.dates,rows:[],chart:null};
     render();return;
    }
    const market=await call('market');if(seq!==ticket)return;data=market;
    if(state.page==='rivals'){
      const id=state.app||data.rows[0]?.id;
      if(id){
       const out=await call('rival',{appId:id});
       if(seq!==ticket)return;
       nextDetail.rival=out;
       if(!data.rows.some(a=>a.id===id))nextDetail.outside={...out.app,external:true};
      }
    }
    if(state.page==='hunter'){
      const [report,archive]=await Promise.all([call('hunter'),call('project-specs')]);
      if(seq!==ticket)return;
      nextDetail.hunt=report;nextDetail.specs=archive.items;
    }
    if(state.page==='global'||state.page==='admin'||state.page==='overview')nextDetail.coverage=await call('countries');
    if(seq!==ticket)return;
    if(state.app&&!data.rows.some(row=>row.id===state.app)&&['apps','reviews'].includes(state.page)){
      const {app}=await call('search-app',{appId:state.app});
      if(seq!==ticket)return;
      if(app)detail.outside=nextDetail.outside={...app,name:app.title,publisher:app.id,external:true};
      else throw Error('Ứng dụng không có trong phạm vi này. Hãy mở Tìm trên cửa hàng.');
    }
    if(state.page==='apps'&&activeApp()){
      const params={appId:activeApp().id};
      const [past,spread]=await Promise.all([call('history',params),call('spread',{...params,day:data.chart?.data_day||state.day})]);
      nextDetail.history=past.rows; nextDetail.spread=spread.items;
    }
    if(state.page==='reviews'&&activeApp())nextDetail.review=(await call('reviews',{appId:activeApp().id})).scan;
    if(state.page==='keywords'&&(keyword||data.keywords.length)){keyword=keyword||data.keywords[0].term;nextDetail.search=(await call('keyword',{term:keyword,appId:activeApp()?.id||''})).scan;}
    if(state.page==='compare'){if(!selected.length)selected=data.rows.slice(0,2).map(a=>a.id);nextDetail.histories=await Promise.all(selected.map(async id=>({id,history:(await call('history',{appId:id})).rows})));}
 }catch(err){if(seq===ticket){failure=err.message;if(state.app&&!data?.rows.some(r=>r.id===state.app))data=null;}}
 if(seq===ticket){detail=nextDetail;render();}
}
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3300);}
function menus(){return [['Điều hành',32],['Thị trường',0,22,21,20,19,16,18,15,12,1,2],['Theo dõi chuyên sâu',23,24,25,26,27],['Kiểm chứng sản phẩm',28,29,30,31],['Nghiên cứu',17,14,3,4,5,6,7],['Không gian làm việc',13,8,9,10,11]].map(([g,...indices])=>`<div class="navgroup"><small>${g}</small>${indices.map(i=>{const [p,label,ic]=pages[i];return `<button title="${label}" data-act="page" data-arg="${p}" class="nav ${state.page===p?'active':''}">${icon(ic,18)}<span>${label}</span></button>`}).join('')}</div>`).join('')}
function render(){
 const title=pages.find(p=>p[0]===state.page)[1],chart=data?.chart;
 document.title=title+' · TAKI App Intelligence';
 const extensionHeaders={factory:factoryHeader,healthdata:healthDataHeader,reviewaudit:auditHeader,products:productsHeader,experiments:experimentHeader,aso:asoHeader,studio:studioHeader,competitive:competitiveHeader,owned:ownedHeader,visibility:visibilityHeader};
 const dates=[['','Bảng gần nhất'],...(data?.dates||[]).map(x=>[x.day,dayText(x.day)])];
 $('#root').innerHTML=`<div id="shade" data-act="menu"></div><aside><div class="brand"><svg viewBox="0 0 40 37"><path fill="#215cf7" d="M1 4h37l-6 9H2Z"/><path fill="#173fca" d="M16 15h13L17 34H5Z"/></svg><div><strong>TAKI</strong><small>App Intelligence · 3.0.1</small></div></div><nav>${menus()}</nav></aside>
 <div class="work"><header class="liveHeader"><div class="row">${button('Menu','menu','','mobile','Menu')}<b>TAKI <span>App Intelligence</span></b><span class="liveBadge"><i></i>Dữ liệu thực</span></div><div class="row"><a href="/demo" class="sampleLink">Bản mẫu</a>${button('Trợ lý AI','page','assistant','blue aiBtn','Sparkles')}</div></header>
 <main>${Object.hasOwn(extensionHeaders,state.page)?extensionHeaders[state.page]():state.page==="validation"?validationHeader(dates):state.page==="money"?moneyHeader(dates):state.page==="scanner"?scHeader(dates):state.page==="business"?biHeader(dates):state.page==="builder"?builderHeader(dates):state.page==="niches"?nicheHeader(dates):`<div class="liveHead"><div><h1>${title}</h1><span class="statusMsg">${esc(storeNames[state.store]+' · '+countryNames[state.country])} · ${chart?collections[state.collection][0]+' · '+categoryMap[state.category][0]+' · '+dayText(chart.data_day):'Chờ bảng xếp hạng'}</span></div><div class="filters">${select('store','Cửa hàng',Object.entries(storeNames),state.store)}${select('country','Quốc gia',Object.entries(countryNames),state.country)}${select('day','Ngày dữ liệu',dates,state.day)}</div></div>
 ${scopeToolbar(chart)}${chart?.ingestion==='apple_file'?'<div class="note gap">Bảng nhập từ tệp Apple RSS · Nguồn cập nhật '+localized(chart.source_updated)+'</div>':''}`}<div class="livePage" id="view">${failure?`<div role="alert" class="diag">${esc(failure)} ${button('Tải lại','reload','','link')}</div>`:''}${data?content():failure?'':msg('Đang kết nối cơ sở dữ liệu…')}</div><footer><span>TAKI App Intelligence · Giờ Việt Nam</span><a href="/source.zip" download>Tải mã nguồn ZIP</a><span>${chart?esc(chart.source)+(chart.ingestion==='apple_file'?' · Tệp RSS Apple':'')+' · '+localized(chart.observed_at):''}</span></footer></main></div>`;
 if(pending)$('#view').setAttribute('aria-busy','true');
}
function noData(){return panel('Chưa có bảng trong phạm vi đã chọn',msg('Chọn Lấy bảng để ghi mốc đầu tiên cho '+categoryMap[state.category][0]+' · '+collections[state.collection][0]+'.')+button('Lấy bảng từ '+storeNames[state.store],'scan','','blue','RefreshCw'))}
function listing(list,selectable=false){
 return table([...(selectable?['Chọn']:[]),'Hạng','Ứng dụng','Hôm trước','Biến động','Điểm',''],list.map(a=>[
 ...(selectable?[`<input type="checkbox" data-choose="${esc(a.id)}" aria-label="So sánh ${esc(a.name)}" ${selected.includes(a.id)?'checked':''}>`]:[]),
 '<strong class="rank '+(a.rank<=3?'leadRank':'')+'">#'+a.rank+'</strong>',identity(a),a.previous?'#'+a.previous:'—',delta(a.delta),a.rating==null?'—':a.rating.toLocaleString('vi-VN',{maximumFractionDigits:2}),
 button(watched(a.id)?'Đã lưu':'Theo dõi','watch',a.id,watched(a.id)?'soft':'',watched(a.id)?'BookmarkCheck':'Bookmark')
 ]));
}
function metric(label,value,note,ic,color){return `<div class="box kpi" style="--tint:${color}"><div class="row"><span class="kico">${icon(ic)}</span>${label}</div><div class="kvalue"><strong>${value}</strong></div><small>${esc(note)}</small></div>`}
function summary(){
 const d=data,none='Chờ mốc liền trước',has=!!d.prior;
 return `<div class="grid kpis liveMetrics">${metric('Độ sâu bảng',d.chart.depth,'Ứng dụng có thứ hạng','Trophy','#2056e7')}${metric('Tăng hạng',has?d.rows.filter(x=>x.delta>0).length:'—',has?'So với '+dayText(d.prior.data_day):none,'TrendingUp','#08a57f')}${metric('Mới vào bảng',has?d.rows.filter(x=>x.entered).length:'—',has?'Trong độ sâu chung':none,'CirclePlus','#8d50e6')}${metric('Đang theo dõi',d.watches.length,'Trong kho và thị trường này','Bookmark','#d08d20')}</div>`;
}
function overview(){if(!data.chart)return noData();
 return summary()+globalStrip()+`<div class="liveGrid">${panel('Dẫn đầu · '+collections[state.collection][0],listing(data.rows.slice(0,6)),button('Toàn bộ bảng','page','charts','link'))}${panel('Bản tin thị trường',`<span class="symbolTile">${icon('Sparkles',24)}</span><p><b>${esc(data.rows[0].name)}</b> đứng đầu trong ${data.chart.depth} ứng dụng đã quan sát.</p><p>${data.prior?'Đã có số liệu so sánh với '+dayText(data.prior.data_day)+'.':'Đây là mốc nền. Khi có bảng ngày liền trước, hệ thống sẽ tính biến động.'}</p>${button('Mở bản tin','page','reports','soft','Newspaper')}<hr><span class="stamp">${esc(data.chart.source)}${data.chart.ingestion==='apple_file'?' · Tệp RSS Apple':''}<br>Ghi lúc ${localized(data.chart.observed_at)}</span>`,'','story')}</div>`+panel('Lịch sử thu thập',table(['Ngày dữ liệu','Số phiên bản',''],data.dates.slice(0,7).map(x=>[dayText(x.day),x.revisions,button('Xem bảng','day',x.day,'link')])));
}
function filtered(){
 let rows=[...data.rows];if(query)rows=rows.filter(x=>norm([x.name,x.publisher,x.id].join(' ')).includes(norm(query)));
 if(state.page==='trends'){
  if(signal==='out')return data.exits.filter(a=>!query||norm(a.name).includes(norm(query)));
  if(signal==='up')rows=rows.filter(a=>a.delta>0);if(signal==='down')rows=rows.filter(a=>a.delta<0);if(signal==='new')rows=rows.filter(a=>a.entered);
  if(signal==='all')rows=rows.filter(a=>a.delta!==null&&a.delta!==0||a.entered);
 }
 if(sort==='rise')rows.sort((a,b)=>(b.delta??-999)-(a.delta??-999));if(sort==='fall')rows.sort((a,b)=>(a.delta??999)-(b.delta??999));
 return rows;
}
function chartResults(){
 const rows=filtered();if(state.page==='trends'&&!data.prior)return msg('Chưa có bảng của ngày liền trước để xác nhận tăng, giảm hoặc rời bảng.');
 const list=state.page==='trends'&&signal==='out'?table(['Hạng trước','Ứng dụng'],rows.map(a=>['#'+a.rank,esc(a.name)])):listing(rows.slice(0,perPage),true);
 return '<small>'+rows.length+' ứng dụng phù hợp</small>'+list+(rows.length>perPage?button('Xem thêm','more','','soft'):'');
}
function charts(){
 if(!data.chart)return noData();return panel(state.page==='charts'?'Top '+data.chart.depth+' · '+collections[state.collection][0]:'Biến động cùng nguồn',
 `<div class="toolbar"><input type="search" placeholder="Tìm tên, mã hoặc nhà phát hành" aria-label="Tìm ứng dụng" id="query" value="${esc(query)}">${select('order','Sắp xếp',[['rank','Theo hạng'],['rise','Tăng nhiều nhất'],['fall','Giảm nhiều nhất']],sort)}${state.page==='trends'?select('signal','Loại tín hiệu',[['all','Mọi biến động'],['up','Tăng hạng'],['down','Giảm hạng'],['new','Mới vào'],['out','Rời bảng']],signal):''}</div><div id="results">${chartResults()}</div>`,button('So sánh ('+selected.length+')','page','compare','soft','Layers2')+button('CSV','csv','','','FileDown'));
}
function appSelector(){
 const options=data.rows.map(a=>[a.id,'#'+a.rank+' · '+a.name]);
 if(detail.outside)options.unshift([detail.outside.id,detail.outside.name]);
 return select('app','Ứng dụng',options,activeApp()?.id);
}
function storeUrl(a){return state.store==='ios'?'https://apps.apple.com/'+state.country.toLowerCase()+'/app/id'+encodeURIComponent(a.id):'https://play.google.com/store/apps/details?id='+encodeURIComponent(a.id)+'&gl='+state.country.toLowerCase()+'&hl='+({VN:'vi',US:'en',JP:'ja'}[state.country]);}
function profile(){const a=activeApp();if(!a)return noData();const hist=detail.history||[];
 return panel(a.name,`<div class="between"><div class="row">${identity(a)}<span class="dimTag">${a.external?"Ngoài phần quan sát":"#"+a.rank}</span>${a.external?"":delta(a.delta)}</div><div class="marketActions">${button(watched(a.id)?'Bỏ theo dõi':'Theo dõi','watch',a.id,'soft','Bookmark')}${button('Phân tích đối thủ','rv-open',a.id,'soft','ScanSearch')}${a.external?'':button('Chấm điểm','h-from-app',a.id,'soft','Radar')+button('Tạo cơ hội','task',a.id,'blue','Plus')}</div></div><p>${esc(a.publisher||'Chưa có nhà phát hành')} · ${esc(a.genre||'Chưa có thể loại')} · ${esc(a.id)}</p><a target="_blank" rel="noreferrer" href="${storeUrl(a)}">Mở trang trên ${storeNames[state.store]}</a>`,appSelector())+
 appResearch(a)+panel('Lịch sử thứ hạng',historyPlot(hist)+table(['Ngày dữ liệu','Thứ hạng','Độ sâu'],hist.map(h=>[dayText(h.day),h.rank?'#'+h.rank:'Ngoài phần quan sát',h.depth])),button('Đọc đánh giá','page','reviews','soft','MessagesSquare'));}
function compare(){
 const present=selected.map(id=>data.rows.find(a=>a.id===id)).filter(Boolean);
 const pick=select('compareAdd','Thêm đối thủ',[['','Thêm đối thủ…'],...data.rows.filter(a=>!selected.includes(a.id)).map(a=>[a.id,a.name])],'');
 return panel('Nhóm so sánh · '+present.length+'/5',`<div class="choices">${present.map(a=>button(a.name+' ×','unpick',a.id,'soft')).join('')}</div>`,pick)+panel('Đối chiếu thứ hạng',present.length<2?msg('Chọn ít nhất hai ứng dụng trong cùng bảng.'):table(['Chỉ số',...present.map(a=>a.name)],[
 ['Phân tích',...present.map(a=>button('Hồ sơ đối thủ','rv-open',a.id,'link'))],
 ['Hạng hiện tại',...present.map(a=>'#'+a.rank)],['Hạng hôm trước',...present.map(a=>a.previous?'#'+a.previous:'—')],['Thay đổi',...present.map(a=>delta(a.delta))],['Điểm cửa hàng',...present.map(a=>a.rating==null?'—':a.rating.toLocaleString('vi-VN',{maximumFractionDigits:2}))],['Nhà phát hành',...present.map(a=>esc(a.publisher||'—'))],
 ...data.dates.slice(0,14).map(d=>[dayText(d.day),...present.map(a=>{const h=detail.histories?.find(x=>x.id===a.id)?.history.find(h=>h.day===d.day);return h?.rank?'#'+h.rank:'—'})])
 ]));}
function publishers(){let groups=new Map();for(const a of data.rows){const name=a.publisher||'Chưa có tên';if(!groups.has(name))groups.set(name,[]);groups.get(name).push(a);}
 return panel('Nhà phát hành trong bảng',publisher&&groups.has(publisher)?listing(groups.get(publisher)):table(['Nhà phát hành','Số ứng dụng','Hạng tốt nhất','Ứng dụng dẫn đầu'],[...groups].sort((a,b)=>b[1].length-a[1].length).map(([name,rows])=>[button(name,'publisher',name,'link'),rows.length,'#'+rows[0].rank,identity(rows[0])])),publisher?button('Tất cả nhà phát hành','publisher','','link'):'');}

