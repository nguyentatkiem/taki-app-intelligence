const studioLabels={telegram:'Telegram',slack:'Slack',discord:'Discord'};
const studioStatuses={pending:'Chờ gửi',sending:'Đang gửi',sent:'Đã gửi',uncertain:'Kiểm tra kênh',retry:'Chờ gửi lại',failed:'Lỗi gửi',cancelled:'Đã hủy'};
function studioHeader(){
 return `<div class="liveHead"><div><h1>Theo dõi nhà phát hành</h1><span class="statusMsg">Danh mục và đề xuất từ cửa hàng</span></div><div class="filters">${select('store','Kho ứng dụng',Object.entries(storeNames),state.store)}${select('country','Quốc gia',Object.entries(countryNames),state.country)}</div></div>`;
}
const studioLink=(u,t)=>`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`;
function studioView(){
 const b=detail.studio,p=detail.studioProfile,port=detail.studioPortfolio;
 const hint=b.store==='ios'?'544007664':'com.google.android.youtube';
 const search=`<form class="toolbar" id="studioFind"><label>Mã ứng dụng <input required name="appId" maxlength="200" value="${esc(p?.appId||'')}" placeholder="${hint}"></label><button class="btn blue">Tra nhà phát hành</button></form>`;
 const profile=p?panel(p.name||p.publisherId,`<p>${esc(p.title)} · ${studioLink(p.sourceUrl,'Trang cửa hàng')}</p>`+
  (p.similar.length?table(['Ứng dụng cửa hàng gợi ý','Mã'],p.similar.map(a=>[studioLink(studioAppUrl(b,a.id),a.title),esc(a.id)])):
   msg(p.similarAvailable?'Mục gợi ý trống.':'Nguồn chưa cung cấp mục gợi ý cho ứng dụng này.')),
  button('Theo dõi nhà phát hành','studio-sub',p.appId,'blue','Bookmark')):'';
 const follows=b.follows.map(f=>{
  const options=Object.entries(studioLabels).map(([k,name])=>`<label><input type="checkbox" name="channel" value="${k}" ${f.channels.includes(k)?'checked':''} ${b.channels[k]?'':'disabled'}> ${name}${b.channels[k]?'':' (chưa kết nối)'}</label>`).join(' ');
  return `<article class="run"><div><h3>${esc(f.publisher_name)}</h3><p>${f.enabled?'Đang theo dõi':'Đã dừng'} · ${f.last_seen?f.total+' app · '+localized(f.last_seen):'Chờ mốc quan sát đầu tiên'}</p>
  ${f.failure?'<p class="diag" role="status">'+esc(f.failure)+'</p>':''}
  <form class="toolbar" data-studio-form="${esc(f.id)}"><fieldset><legend>Kênh nhận tin</legend>${options}</fieldset><button class="btn soft">${f.enabled?'Lưu kênh nhận tin':'Theo dõi lại'}</button></form>
  <div class="choices">${f.enabled?button('Quét danh mục','studio-scan',f.id,'blue')+button('Dừng theo dõi','studio-stop',f.id):''}${f.last_seen?button('Xem danh mục','studio-show',f.id,'soft'):''}</div></div></article>`;
 }).join('');
 const portfolio=port?panel('Danh mục · '+port.publisher_name,`<p>${localized(port.last_seen)} · ${esc(port.coverage)} · ${studioLink(port.source_url,'Nguồn quan sát')}</p>`+
 table(['Ứng dụng','Ngày phát hành công bố','Lần đầu thấy'],port.rows.map(a=>[studioLink(a.url,a.title),dayText(a.released),localized(a.first_seen)]))):'';
 return panel('Tra cứu từ một app',search)+profile+panel('Nhà phát hành đang quản lý',follows||msg('Tra một mã ứng dụng rồi chọn Theo dõi nhà phát hành.'))+portfolio+
 panel('App mới quan sát trong danh mục','<p>Lần quét đầu làm mốc. Khi cửa hàng cung cấp ngày phát hành, TAKI đối chiếu ngày đó với kỳ quan sát. Danh mục có thể bị cửa hàng giới hạn.</p>'+
 table(['Ứng dụng','Nhà phát hành','Phát hiện','Thời điểm','Kênh gửi'],b.events.map(e=>[studioLink(e.url,e.title),esc(e.publisher_name),e.kind==='released'?'Có ngày phát hành trong kỳ':'Lần đầu thấy sau mốc',localized(e.detected_at),Object.entries(e.delivery).map(([c,s])=>esc(studioLabels[c]+' · '+studioStatuses[s])).join('<br>')||'Chỉ trong TAKI'])));
}
function studioAppUrl(b,id){
 return b.store==='ios'?'https://apps.apple.com/'+b.country.toLowerCase()+'/app/id'+encodeURIComponent(id):
 'https://play.google.com/store/apps/details?'+new URLSearchParams({id,gl:b.country.toLowerCase()});
}
async function studioReload(alive,msgText){
 const b=await call('studio');
 if(!alive())return;
 detail.studio=b;detail.studioPortfolio=null;failure='';render();if(msgText)toast(msgText);
}
document.addEventListener('submit',e=>{
 const form=e.target;
 if(form.id!=='studioFind'&&!form.dataset.studioForm)return;
 e.preventDefault();if(!detail.studio)return;
 const values=new FormData(form);
 hWork(async alive=>{
  if(form.id==='studioFind'){
   const appId=String(values.get('appId')).trim(),p=await call('studio-profile',{appId},true);
   if(alive()){detail.studioProfile={...p,appId};failure='';render();}
  }else{
   await call('studio-follow',{followId:form.dataset.studioForm,enabled:true,channels:values.getAll('channel')},true);
   await studioReload(alive,'Đã lưu lựa chọn theo dõi.');
  }
 });
});
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act^="studio-"]');if(!el||!detail.studio)return;
 const {act,arg}=el.dataset;
 hWork(async alive=>{
  if(act==='studio-show'){
   const p=await call('studio-portfolio',{followId:arg});
   if(alive()){detail.studioPortfolio=p;failure='';render();}
   return;
  }
  if(act==='studio-sub'){
   const result=await call('studio-follow',{appId:arg},true);
   try{await call('studio-refresh',{followId:result.id},true);}catch(err){await studioReload(alive);throw err;}
  }else if(act==='studio-stop')await call('studio-follow',{followId:arg,enabled:false},true);
  else if(act==='studio-scan'){
   try{await call('studio-refresh',{followId:arg},true);}catch(err){await studioReload(alive);throw err;}
  }else return;
  await studioReload(alive);
 });
});
