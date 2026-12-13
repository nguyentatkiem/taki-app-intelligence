const cleanTemplate='<!doctype html>\n'+'<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TAKI App Intelligence</title>'+$('#takiStyle').outerHTML+'</head><body><div id="app"></div><div id="float"></div><div id="tt"></div><div id="toast" role="status"></div>'+$('#licenses').outerHTML+$('#logic').outerHTML+'</body></html>' ;
function download(name,type,content){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function csv(){
 let ls=state.page===10?picks():filteredRows();if(!ls.length)return notify('Không có kết quả để xuất.');
 download(`TAKI_MAU_${pages[state.page]}_${state.country}_202612${pad(12-state.day)}_r1.csv`,'text/csv;charset=utf-8','\ufeff'+[['Loại dữ liệu','Ngày','Kho','Quốc gia','Danh mục','Mã','Ứng dụng','Nhà phát hành','Hạng trước','Hạng mới','Thay đổi','Điểm'],...ls.map(a=>['DỮ LIỆU MẪU',date(state.day,true),shops[state.shop],state.country,cats[a.c],appid(a),a.name,a.pub,a.prev,a.rank,a.delta,a.rate])].map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\r\n'))
}
function render(){gid=0;plotData={};simulate();document.title=titles[state.page]+' · TAKI App Intelligence';$('#app').innerHTML=layout();$('#tt').hidden=true}
function route(reset=true){
 closePanel();parse();pageSize=15;query='';detailTab=0;adminTab=0;watchTab=0;keywordMode='all';graphLines=[true,true,true,true,true];plotType='chart';sort=state.page===2?'delta':'rank';asc=state.page===2&&filt!=='down'&&filt!=='out'?-1:1;render();if(reset)window.scrollTo(0,0)
}
function go(p,over={}){let h=url(p,over);history.replaceState({y:scrollY,q:query,size:pageSize,sort,asc},'',location.href);if(location.hash!==h)history.pushState(null,'',h);route()}
function setScope(over){if([3,6,7].includes(state.page)&&over.cat>=0&&cur().c!==over.cat)over.id=over.cat*100;go(state.page,{f:filt,t:topic,r:stars,b:groupPub,...over})}
window.addEventListener('popstate',evt=>{route();if(evt.state){query=evt.state.q||'';pageSize=evt.state.size||15;sort=evt.state.sort;asc=evt.state.asc;render();scrollTo(0,evt.state.y||0)}});
function refresh(msg){closePanel();persist();render();if(msg)notify(msg)}
function addComp(i){if(ids().includes(i))return true;if(ids().length===5){notify('Tối đa 5 ứng dụng. Hãy bỏ một lựa chọn trước.');return false}ids().push(i);return true}
function removeComp(i){db.comp=ids().filter(x=>x!==i)}
function watch(i){let a=get(i),yes=saved(a);if(yes)db.watch=watchList().filter(x=>!same(x,a));else watchList().unshift({i,scope:scope()});refresh(yes?'Đã bỏ theo dõi ứng dụng':'Đã thêm '+a.name+' vào danh sách')}
function action(str){
 let [k,v,b,c]=str.split(':'),i=+v,a=all[i],p=state.page;
 switch(k){
 case 'go':go(i,[3,6,7].includes(i)&&state.cat>=0&&cur().c!==state.cat?{id:state.cat*100}:{});break;case 'app':go(3,{id:i,cat:state.cat===-1?-1:a.c});break;
 case 'menu':document.body.classList.toggle('openNav');break;
 case 'close':closePanel();break;
 case 'search':case 'selectApp':case 'addComp':case 'addWatch':case 'createTask':search(k);break;
 case 'res':if(searchMode==='createTask')task(a);else if(searchMode==='addWatch'){if(saved(a))notify('Ứng dụng này đã được theo dõi');else watch(i)}else if(searchMode==='addComp'){if(addComp(i))refresh()}else go(searchMode==='search'?3:p,{id:i,cat:state.cat<0?-1:a.c});break;
 case 'signal':go(p===1?1:2,{f:v});break;case 'heat':go(2,{country:v,cat:+b,f:'fast'});break;
 case 'samecat':go(1,{cat:i});break;case 'pub':go(5,{b:v,cat:-1});break;
 case 'detailTab':if(i===3||i===4)go(i===3?7:6);else {detailTab=i;render()}break;
 case 'compare':{let others=ids().filter(x=>x!==i&&get(x).c===a.c);db.comp=[i,...(others.length?others:all.filter(x=>x.c===a.c&&x.i!==i).slice(0,2).map(x=>x.i))];persist();go(4,{id:i});break}
 case 'pin':removeComp(i);ids().unshift(i);refresh();break;
 case 'delComp':removeComp(i);refresh();break;
 case 'saveComp':if(ids().length<2)return notify('Cần ít nhất hai ứng dụng.');openPanel('Lưu nhóm so sánh',form('compForm',field('Tên nhóm','group',db.group?.name||'Nhóm theo dõi','text',true,'maxlength="80"')+'<small>Thay thế nhóm lưu gần nhất trên thiết bị này.</small>'));break;
 case 'loadComp':db.comp=[...db.group.ids];refresh();break;
 case 'gap':go(6,{id:ids()[0]});keywordMode='gap';render();break;
 case 'kwTab':case 'allKeys':keywordMode=i?'gap':'all';query='';render();break;
 case 'keys':openPanel('Thêm từ khóa',form('keyForm',field('Mỗi từ khóa trên một dòng','keys','','area',true,'autofocus')+'<small>Bỏ qua từ khóa trùng. Lịch mô phỏng không thu thập thật.</small>','Thêm vào danh sách'));break;
 case 'key':activeKey=scope()+'-'+state.id+'-'+i;openPanel('Ghi chú từ khóa',form('noteForm',field(e(words()[i]),'text',db.notes?.[activeKey]||'','area',false)));break;
 case 'topic':go(7,{t:topic===i?-1:i,r:2});break;case 'clearRev':go(7);break;
 case 'reviews':go(7,{id:i});break;case 'evidence':go(7,{id:i,r:2,t:dominant(a)});break;
 case 'source':go(7,{id:i,r:2,t:+c,day:+b,cat:a.c});break;
 case 'watch':watch(i);break;case 'wt':watchTab=i;render();break;
 case 'alert':alertUI();break;case 'toggleRule':alerts()[i].active=!alerts()[i].active;refresh();break;
 case 'rmRule':alerts().splice(i,1);refresh('Đã xóa quy tắc mẫu');break;
 case 'notices':db.read=true;persist();$('.bell i')?.remove();openPanel('Thông báo',notes()+btn('Quản lý cảnh báo','openRules','Bell','soft'));break;
 case 'openRules':go(8);watchTab=1;render();break;
 case 'task':task(a);break;case 'editTask':{let t=tasks().find(x=>x.id===v);task(get(t.i),t);break}
 case 'brief':brief(a);break;case 'ai':ai();break;case 'ask':answer(i);break;
 case 'print':window.print();break;case 'export':csv();break;
 case 'user':case 'sample':info();break;case 'demo':go(0,{...defaults});brief(get(28));break;
 case 'confirmReset':openPanel('Khôi phục dữ liệu mẫu',form('resetForm','<p>Xóa bộ lọc, ghi chú, hồ sơ và thay đổi đã lưu trong bản mẫu trên trình duyệt này?</p>','Khôi phục'));break;
 case 'adm':adminTab=i;render();break;case 'pause':db.pause=!db.pause;refresh();break;case 'off':db.off=!db.off;refresh();break;
 case 'filters':filtersModal();break;
 case 'clearCat':setScope({cat:-1});break;
 case 'resetFilters':delete db.defaultSet;persist();go(p,{cat:-1,shop:0,day:0,country:'VN',f:'all'});break;
 case 'copy':{let href=location.href.split('#')[0]+url(p,{t:topic,r:stars,f:filt,b:groupPub});let failure=()=>openPanel('Liên kết nội bộ',field('Sao chép liên kết','href',href,'text',false,'readonly autofocus'));if(navigator.clipboard)navigator.clipboard.writeText(href).then(()=>notify('Đã sao chép liên kết hiện tại'),failure);else failure();break}
 case 'offline':download('TAKI_App_Intelligence_UX_V1.html','text/html;charset=utf-8',cleanTemplate);notify('Bản ngoại tuyến dùng dữ liệu mẫu ban đầu.');break;
 case 'order':asc=sort===v?-asc:v==='delta'||v==='rate'?-1:1;sort=v;render();break;
 case 'more':pageSize+=15;render();break;
 case 'plotType':plotType=plotType==='chart'?'table':'chart';render();break;
 case 'legend':{let n=p===0?2:p===3?1:ids().length;if(n===1){plotType=plotType==='chart'?'table':'chart'}else if(graphLines[i]!==false&&range(n).filter(k=>graphLines[k]!==false).length===1)return notify('Cần ít nhất một đường hiển thị.');else graphLines[i]=graphLines[i]===false;render();break}
 }
}
document.addEventListener('click',ev=>{if(ev.target.classList.contains('scrim'))return closePanel();let t=ev.target.closest('[data-a]');if(t)action(t.dataset.a)});
document.addEventListener('change',ev=>{
 let el=ev.target,v=el.value,s=el.dataset.s;
 if(['shop','country','day','cat'].includes(s))setScope({[s]:s==='country'?v:+v});
 if(s==='mobileOrder'){[sort,asc]=v.split(',');asc=+asc;render()}
 if(s==='signal')go(1,{f:v});
 if(s==='period'){period=Number(v);history.replaceState(null,'',url(state.page));render()}
 if(s==='star')go(7,{t:topic,r:+v});
 if(s==='topic')go(7,{r:stars,t:+v});
 if(el.dataset.compare){let i=+el.dataset.compare;if(el.checked){if(!addComp(i))el.checked=false}else removeComp(i);persist();render()}
 if(el.name==='status')$('#closure').hidden=v!=='2';
})
document.addEventListener('input',ev=>{let el=ev.target;
 if(el.id==='q'){query=el.value;pageSize=15;$('#results').innerHTML=(state.page===5?pubRes:state.page===6?keywordList:listResult)()}
 if(el.id==='searchInput'){searchText=el.value.trim();suggest()}
})
document.addEventListener('submit',ev=>{
 ev.preventDefault();let el=ev.target,data=Object.fromEntries(new FormData(el)),id=el.id;for(let k in data)data[k]=data[k].trim();
 if(Array.from(el.querySelectorAll('[required]')).some(f=>!f.value.trim()))return notify('Vui lòng điền các trường bắt buộc.');
 switch(id){
 case 'chatForm':answer(-1,data.message);el.reset();return;
 case 'filterForm':{let settings={cat:+data.cat,country:data.country,shop:+data.shop,day:+data.day};if(data.defaultSet)db.defaultSet=settings;persist();setScope(settings);return}
 case 'taskForm':{if(data.status==='2'&&!data.result)return notify('Cần ghi kết quả trước khi kết luận.');let t={...taskDraft,...data,id:taskDraft.id||'t'+Date.now(),status:+data.status,verdict:data.status==='2'?data.verdict:'',logs:[...(taskDraft.logs||[]),date(0)+' · '+data.owner+' · '+['Bản nháp','Đang kiểm chứng','Đã kết luận'][Number(data.status)]]};db.tasks=[t,...tasks().filter(x=>x.id!==t.id)];persist();go(9,{cat:-1});notify('Đã lưu hồ sơ trên thiết bị này.');return}
 case 'compForm':db.group={name:data.group,ids:[...ids()]};refresh('Đã lưu nhóm so sánh');return;
 case 'keyForm':{let prev=words().map(norm),added=[];for(let s of data.keys.split('\n').map(x=>x.trim().replace(/\s+/g,' ').normalize('NFC'))){if(s&&!prev.includes(norm(s))){added.push(s);prev.push(norm(s))}}db.keys??={};db.keys[scope()]=[...(db.keys[scope()]||[]),...added];keywordMode='all';query='';refresh('Đã thêm '+added.length+' từ khóa mới.');return}
 case 'noteForm':db.notes??={};db.notes[activeKey]=data.text;refresh('Đã lưu ghi chú.');return;
 case 'alertForm':{let r={scope:scope(),i:+data.i,n:+data.n,dir:+data.dir,active:true};if(alerts().some(v=>v.scope===scope()&&v.i===r.i&&v.dir===r.dir&&v.n===r.n))return notify('Đã có quy tắc này.');alerts().push(r);watchTab=1;db.read=false;refresh('Đã tạo quy tắc cảnh báo mẫu.');return}
 case 'resetForm':db={};persist();period=14;go(0,defaults);return
 }
})
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape')closePanel();
 if((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='k'){ev.preventDefault();search('search')}
 if(ev.key==='Enter'&&ev.target.id==='searchInput')$('#suggest .result')?.click();
 if(ev.key==='Tab'&&modal){let fields=$$('#float button,#float input,#float select,#float textarea').filter(f=>f.offsetParent),first=fields[0],last=fields.at(-1);if(ev.shiftKey&&document.activeElement===first){ev.preventDefault();last.focus()}else if(!ev.shiftKey&&document.activeElement===last){ev.preventDefault();first.focus()}}
})
document.addEventListener('pointermove',ev=>{
 let g=ev.target.closest('.graph'),tt=$('#tt');if(!g||modal){tt.hidden=true;$$('.guide').forEach(x=>x.style.display='none');return}
 let {series,n}=plotData[g.dataset.plot],rect=g.getBoundingClientRect(),idx=Math.min(n-1,Math.max(0,Math.round((ev.clientX-rect.left)*(n-1)/rect.width)));
 let bar=g.querySelector('.guide');bar.style.cssText=`display:block;left:${idx*100/(n-1)}%`;tt.hidden=false;tt.innerHTML='<b>'+date(state.day+n-1-idx,true)+'</b>'+series.filter(x=>x.show!==false).map(x=>`<div class="row"><i style="background:${x.color}"></i>${x.name}<b>${x.a[idx]}</b></div>`).join('');
 tt.style.left=Math.max(4,Math.min(innerWidth-tt.offsetWidth-10,ev.clientX+14))+'px';tt.style.top=Math.max(5,ev.clientY-tt.offsetHeight-8)+'px'
})
window.addEventListener('scroll',()=>$('#tt').hidden=true,{passive:true})
if(!location.hash&&db.defaultSet){state={...defaults,...db.defaultSet};history.replaceState(null,'',url(0))}
route();
