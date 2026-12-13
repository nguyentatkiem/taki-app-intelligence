let discovery=null,thread=[],asking=false;
const categoryChoices=Object.entries(categoryMap).map(([k,v])=>[k,v[0]]);
const collectionChoices=Object.entries(collections).map(([k,v])=>[k,v[0]]);
const regionFlag=code=>String.fromCodePoint(...[...code].map(c=>c.charCodeAt(0)+127397));
function scopeToolbar(chart){
 const stale=chart&&chart.data_day!==isoDay()&&!state.day;
 return `<div class="scopebar">
  <div class="choices">${collectionChoices.map(([k,name])=>button(name,'collection',k,k===state.collection?'active':'')).join('')}</div>
  ${select('category','Danh mục',categoryChoices,state.category)}
  <span class="fill"></span>
  ${button('Tìm app','page','discover','','Search')}
  ${chart?button('Cập nhật','scan','','','RefreshCw'):''}
  </div>${stale?'<p class="diag">Bảng gần nhất thuộc ngày '+dayText(chart.data_day)+'. Kiểm tra tình trạng nguồn trước khi dùng số liệu.</p>':''}`;
}
function globalStrip(){
 const found=detail.coverage?.items.filter(x=>x.latest)||[];
 if(!found.length)return '';
 const picked=found.slice(0,5);
 return panel('Dẫn đầu các thị trường',`<div class="leaders">${picked.map(x=>`<button data-act="country" data-arg="${x.country}"><small>${regionFlag(x.country)} ${countryNames[x.country]}</small><b>${esc(x.latest.leader)}</b><small>${dayText(x.latest.data_day)} · Top ${x.latest.depth}</small></button>`).join('')}</div>`,button('Xem '+found.length+' thị trường','page','global','link'));
}
function schedulePanel(){
 const c=detail.coverage;if(!c)return '';
 return importPanel()+panel('Lịch quét · '+c.planCount+' bảng',
  `<p>${esc(storeNames[state.store]+' · '+countryNames[state.country]+' · '+collections[state.collection][0]+' · '+categoryMap[state.category][0])}</p>
  <div class="run"><span class="${c.scheduled?'fresh':'dimTag'}">${c.scheduled?'Đã chọn quét định kỳ':'Chỉ quét theo yêu cầu'}</span>
  ${button(c.scheduled?'Dừng quét bảng này':'Thêm vào lịch','schedule',c.scheduled?'0':'1','soft','CalendarDays')}</div>
  <div class="contextRow"><span>Chu kỳ quét</span>${select('frequency','Chu kỳ quét',[['1','Mỗi ngày'],['2','Mỗi 2 ngày'],['7','Mỗi 7 ngày']],String(c.intervalDays))}</div>
  <small>Bản trực tuyến lấy danh sách bảng khi lịch chung bắt đầu. Bấm Cập nhật để kiểm tra bảng đang chọn. Mỗi bảng lấy tối đa một lần thành công mỗi ngày.</small>`);
}
function globalView(){
 const info=detail.coverage;if(!info)return msg('Chưa tải được danh sách thị trường.');
 const saved=info.items.filter(x=>x.latest),today=saved.filter(x=>x.latest.data_day===(state.day||isoDay()));
 return `<div class="grid kpis liveMetrics">
  ${metric('Có dữ liệu',saved.length+'/'+info.items.length,'Thị trường trong loại bảng này','Globe2','#245cda')}
  ${metric('Vị trí đã lưu',number(saved.reduce((s,m)=>s+m.latest.depth,0)),'Tổng các mốc gần nhất','Trophy','#09a277')}
  ${metric(state.day?'Đúng ngày đã chọn':'Đúng ngày hôm nay',today.length,'Theo ngày Việt Nam','CalendarCheck','#9958cf')}
  ${metric('Quét định kỳ',info.items.filter(x=>x.enabled).length,'Thị trường đã chọn','Clock3','#c38319')}
 </div>`+panel('Bảng xếp hạng quốc tế',table(['Thị trường','Ứng dụng đứng đầu','Độ sâu','Ngày nguồn','Lịch',''],
 info.items.map(({country,enabled,latest})=>[button(regionFlag(country)+' '+countryNames[country],'country',country,'link'),esc(latest?.leader||'Chưa thu thập'),latest?.depth||'—',dayText(latest?.data_day),enabled?'Đã chọn':'Thủ công',!latest&&state.day&&state.day!==isoDay()?'—':button(latest?'Mở bảng':'Lấy bảng',latest?'country':'collectCountry',country,'soft')])),button('Quản lý lịch','page','admin','','CalendarDays'));
}
function appResearch(a){
 const list=detail.spread||[];
 const visible=list.filter(x=>x.rank!=null);
 const body=visible.length?table(['Thị trường','Vị trí','Ngày bảng',''],visible.map(x=>[countryNames[x.country],'#'+x.rank,dayText(x.day),button('Mở hồ sơ','foreign',x.country+'|'+x.day+'|'+a.id,'link')])):msg('Ứng dụng chưa xuất hiện ở các mốc gần nhất trong phạm vi đang chọn.');
 return panel('Hiện diện tại '+visible.length+'/'+list.length+' thị trường',body,button('Xem ảnh cửa hàng','creative',a.id,'soft','AppWindow'));
}
function discoverView(){
 const d=discovery;
 const form=`<form id="discoverForm" class="toolbar"><input type="search" required maxlength="120" name="term" placeholder="Tên ứng dụng, ví dụ Duolingo" value="${esc(d?.term||'')}" aria-label="Tên ứng dụng trên kho"><button class="btn blue">Tìm trên ${storeNames[state.store]}</button></form>`;
 const result=d?`<p>${d.results.length} kết quả tìm kiếm · ${localized(d.scanned)} · ${d.chart?'Đối chiếu Top '+d.chart.depth+' ngày '+dayText(d.chart.data_day):'Chưa có bảng xếp hạng để đối chiếu'}</p>`+table(['Vị trí tìm kiếm','Ứng dụng','Vị trí trên bảng',''],d.results.map(a=>['#'+a.keywordRank,button(a.name,'found',a.id,'link'),a.chartRank?'#'+a.chartRank:d.chart?'Ngoài Top '+d.chart.depth:'Chưa rõ',button(watched(a.id)?'Đã lưu':'Theo dõi','watch',a.id,watched(a.id)?'soft':'')])):msg('Nhập tên để tìm cả ứng dụng ngoài bảng đang theo dõi.');
 return panel('Tra cứu ứng dụng trên cửa hàng',form+result);
}
const presets=[
 ['ceo','Bản tin CEO','Tóm tắt thị trường hôm nay','Newspaper'],
 ['trend','Xu hướng','Ứng dụng nào tăng nhanh nhất?','TrendingUp'],
 ['rival','Hồ sơ đối thủ','Đối thủ kiếm tiền thế nào và nên thử gì?','ScanSearch'],
 ['niches','Ý tưởng mới','Top 10 ý tưởng ứng dụng mỗi ngày','Layers'],
 ['hunter','Săn cơ hội','Top 5 app nên nghiên cứu','Radar'],
 ['opportunity','App mới','App nào dưới 90 ngày tuổi?','Lightbulb'],
 ['competitor','Đối thủ','App nào đang cạnh tranh sát nhất?','Layers2'],
 ['review','Phàn nàn','Người dùng chê gì trong mẫu 1–2 sao?','MessagesSquare'],
 ['aso','Từ khóa','Vị trí của app trong các từ khóa đã lưu?','KeyRound'],
 ['product','Sản phẩm','Nên thử cải thiện điều gì từ phản hồi?','FlaskConical'],
 ['monetization','Kiếm tiền','App nào dẫn đầu bảng doanh thu cao?','Coins'],
 ['game','Trò chơi','Game miễn phí nào đứng đầu?','Gamepad2'],
 ['design','Giao diện','Xem ảnh giới thiệu của ứng dụng','AppWindow'],
 ['countries','Quốc tế','Ứng dụng có mặt ở bao nhiêu thị trường?','Globe2']
];
function assistantView(){
 if(!data.chart)return noData();
 return `<div class="helperGrid">${panel('Hỏi trên dữ liệu đã lưu',`<div class="contextRow">${appSelector()}<small>${dayText(data.chart.data_day)} · ${countryNames[state.country]}</small></div>
 <div id="dialogue">${answers()}</div><form id="askForm" class="askLine"><input name="question" maxlength="360" required placeholder="Ví dụ, top 5 ứng dụng dẫn đầu là gì?" aria-label="Câu hỏi cho trợ lý"><button class="btn blue">Hỏi</button></form>
 <small>Trợ lý dùng bộ nhận diện câu hỏi và mô hình phân loại nhận xét trên máy chủ. Câu trả lời dựa vào các bản ghi đã lưu.</small>`)}
 ${panel('Phân tích nhanh','<div class="preset">'+presets.map(([k,label,q,ic])=>button(label,'preset',k,'',ic)).join('')+'</div>','','story')}</div>`;
}
function answers(){
 if(!thread.length)return `<div class="introAsk">${icon('Sparkles',28)}<h2>Hôm nay anh muốn xem gì?</h2><p>Chọn một phân tích nhanh hoặc hỏi về thứ hạng, đối thủ và phản hồi của người dùng.</p>${button('Xem 5 ứng dụng dẫn đầu','preset','leader','soft')}</div>`;
 return thread.map(({q,r},i)=>{
 if(!r)return `<div class="question">${esc(q)}</div><p>Đang đối chiếu dữ liệu…</p>`;
 const open=r.next==='rivals'?button('Mở hồ sơ đối thủ','rv-open',r.items[0].id,'soft','ScanSearch'):r.next==='niches'?button('Xem ngách và ý tưởng','page','niches','soft','Layers'):r.next==='hunter'?button('Mở Săn cơ hội','page','hunter','soft','Radar'):r.next==='creative'?button('Xem ảnh và phiên bản','creative',r.items[0]?.id,'soft'):r.next?button('Xem dữ liệu gốc','detailLink',i,'soft'):'';
 const evidence=(r.references||[]).map(x=>`<button class="ref" data-act="reference" data-arg="${i}|${x.id}">${esc(x.source)} · ${x.country} · ${dayText(x.day)} · Top ${x.depth}<small>${esc(x.id)}</small></button>`).join('');
 return `<div class="question">${esc(q)}</div><div class="answer"><p>${esc(r.text)}</p>
 ${(r.items||[]).map(a=>`<div class="answerItem"><strong>#${a.rank}</strong>${button(a.name,'answerApp',i+'|'+a.id,'link')}${a.score!=null?button(a.score+'/100','h-from-app',a.id,'soft'):a.delta!=null?delta(a.delta):''}</div>`).join('')}
 ${(r.samples||[]).map(t=>'<blockquote>'+esc(t)+'</blockquote>').join('')}
 ${r.reviewRef?'<small>Nhận xét · '+localized(r.observed)+' · '+esc(r.reviewRef)+'</small>':''}
 ${r.related&&!r.items.length?button('Mở bảng tương ứng','related',i,'soft'):''}${open}
 ${evidence?'<details><summary>Nguồn đối chiếu</summary>'+evidence+(r.spread||[]).map(x=>'<small>'+esc(x.country+' · '+x.chartId)+'</small>').join('')+(r.keywords||[]).map(x=>'<small>'+esc(x.term+' · '+x.id)+'</small>').join('')+'</details>':''}</div>`;
 }).join('');
}
async function ask(question,intent){
 if(asking||!question.trim())return;
 const item={q:question};const original=thread;
 thread.push(item);asking=true;
 const update=()=>{
  const div=$('#dialogue');
  if(!div||original!==thread)return;
  div.innerHTML=answers();div.scrollTop=div.scrollHeight;
 };
 update();
 try{item.r=await call('assistant',{question,intent,appId:activeApp()?.id},true);}
 catch(error){item.r={text:error.message,items:[]};}
 finally{asking=false;update();}
}
async function openCreative(id){
 const app=data.rows.find(x=>x.id===id)||detail.outside;
 if(!app)return;
 const box=$('#dialog');
 box.innerHTML=`<div class="dialogBody">${heading('Ảnh giới thiệu',button('Đóng','close','','link'))}<div id="assets">Đang đọc hồ sơ cửa hàng…</div></div>`;
 box.showModal();
 const target=$('#assets');
 try{
  const info=await call('creative',{appId:id,chartId:app.external?null:data.chart.id},true);
  const tags=[info.price,info.iap?'Mua trong ứng dụng · '+info.iap:'',info.ads?'Có quảng cáo':'',info.version?'Phiên bản '+info.version:'',info.updated?'Cập nhật '+localized(info.updated):''].filter(Boolean);
  target.innerHTML=`<h3>${esc(info.title)}</h3><p>${esc(tags.join(' · '))}</p>
  <p>${info.assets.length} ảnh · ${localized(info.captured)}</p><div class="shotstrip">${info.assets.map((url,n)=>`<a href="${esc(url)}" target="_blank" rel="noreferrer"><img alt="Ảnh giới thiệu ${n+1}" src="${esc(url)}" referrerpolicy="no-referrer"></a>`).join('')}</div>
  <div id="assetAnalysis"></div>`;
  const first=target.querySelector('img');
  if(first)first.decode().then(()=>{
   if(!target.isConnected)return;
   target.querySelector('#assetAnalysis').textContent=`Ảnh đầu ${first.naturalWidth} × ${first.naturalHeight} px · ${first.naturalHeight>first.naturalWidth?'Khổ dọc':'Khổ ngang'}. Kiểm tra người mới có nhận ra công dụng chính qua ảnh đầu hay cần xem thêm.`;
  }).catch(()=>{});
 }catch(err){target.textContent=err.message;}
}
document.addEventListener('click',async event=>{
 const b=event.target.closest('[data-act]');if(!b)return;
 const {act,arg}=b.dataset;
 if(act==='preset')await ask(presets.find(p=>p[0]===arg)?.[2]||'Top 5 ứng dụng dẫn đầu',arg);
 if(act==='creative')await openCreative(arg);
 if(act==='collection')navigate({collection:arg,app:'',day:''});
 if(act==='country')navigate({country:arg,page:'charts',day:state.day,app:''});
 if(act==='foreign'){const [country,day,app]=arg.split('|');navigate({page:'apps',country,day,app});}
 if(act==='found')navigate({page:'apps',app:arg,day:''});
 if(act==='collectCountry')await mutate(()=>call('collect',{country:arg},true),()=>toast('Đã lấy bảng '+countryNames[arg]));
 if(act==='schedule')await mutate(()=>call('schedule',{enabled:arg==='1',intervalDays:detail.coverage?.intervalDays||1},true),()=>toast('Đã cập nhật lựa chọn cho lần quét tiếp theo.'));
 if(['detailLink','answerApp','related','reference'].includes(act)){
  const [i,id]=arg.split('|'),r=thread[Number(i)].r;
  const ref=r.references?.find(x=>x.id===id)||r.references?.[0];
  const scope=r.related||ref||state;
  navigate({page:act==='detailLink'?r.next:act==='answerApp'?'apps':'charts',app:act==='answerApp'?id:act==='detailLink'?r.items[0].id:'',day:act==='related'?'':ref?.day||'',store:scope.store,country:scope.country,collection:scope.collection,category:scope.category});
 }
});
document.addEventListener('submit',async event=>{
 const f=event.target;
 if(f.id==='discoverForm'){
  const term=new FormData(f).get('term');
  await mutate(async()=>{discovery=await call('discover',{term},true);});
 }
 if(f.id==='askForm'){const question=f.elements.question.value;f.reset();await ask(question);}
});


function importPanel(){
 if(!data?.feedUrl)return '';
 return panel('Nhập bảng Apple RSS',`<p>Tệp phải khớp kho, quốc gia, loại bảng và danh mục đang chọn.</p>
 <div class="toolbar"><a target="_blank" rel="noreferrer" href="${esc(data.feedUrl)}">Mở nguồn Apple</a>
 <label class="btn">Chọn tệp JSON<input id="feedFile" type="file" accept="application/json,.json" hidden></label></div>`);
}
document.addEventListener('change',async event=>{
 const field=event.target;
 if(field.dataset.field==='frequency'){
   const intervalDays=Number(field.value);
   await mutate(()=>call('schedule',{enabled:detail.coverage.scheduled,intervalDays},true),()=>toast('Đã lưu chu kỳ '+intervalDays+' ngày.'));
 }
 if(field.id==='feedFile'&&field.files?.length){
   const file=field.files[0];
   await mutate(async()=>{
     if(file.size>1400000)throw Error('Tệp vượt quá 1,4 MB.');
     let parsed;
     try{parsed=JSON.parse(await file.text());}catch{throw Error('Tệp không phải JSON hợp lệ.');}
     if(!parsed.feed)throw Error('Thiếu dữ liệu RSS Apple.');
     const saved=await call('import-feed',{feed:parsed.feed},true);
     toast('Đã nhập '+saved.count+' vị trí cho ngày '+dayText(saved.day));
   });
 }
});

