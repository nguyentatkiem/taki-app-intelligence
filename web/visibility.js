let visSelected='',visSpan=30;
function visibilityParams(){return {monitorId:visSelected,span:visSpan};}
function visibilityHeader(){
 return '<div class="liveHead"><div><h1>Hiển thị trong tìm kiếm AI</h1><span class="statusMsg">Google AI Mode qua SerpApi</span></div><div class="filters">'+
 select('country','Thị trường',Object.entries(countryNames),state.country)+'</div></div>';
}
function visibilityView(){
 const b=detail.visibility,m=b.monitors.find(x=>x.id===b.id);
 const create=panel('Theo dõi câu hỏi mới',`<form id="visCreate" class="toolbar">
 <label>Thương hiệu hoặc tên app<input name="brand" required maxlength="100" placeholder="TAKI Academy"></label>
 <label>Câu hỏi tìm kiếm<input name="term" required maxlength="260" placeholder="Ứng dụng nào giúp học AI bằng tiếng Việt?"></label>
 <label>Tên khác, cách nhau bằng dấu phẩy<input name="aliases" maxlength="808"></label>
 <label>Ngôn ngữ<input name="language" required maxlength="7" value="${esc(regions[state.country][1])}"></label>
 <button class="btn blue">Lưu câu hỏi</button></form>`);
 if(!m)return create+panel('Lịch sử được nhắc đến',msg('Lưu một câu hỏi để nhập phản hồi SerpApi hoặc bật thu thập định kỳ.'));
 const selector=select('vis-monitor','Câu hỏi được theo dõi',b.monitors.map(x=>[x.id,x.brand+' · '+x.query_text+' ('+x.language+')']),m.id)+
 select('vis-span','Khoảng lịch sử',[[7,'7 ngày'],[30,'30 ngày'],[90,'90 ngày']].map(([i,l])=>[String(i),l]),String(b.span));
 const totals=b.history.reduce((s,x)=>({answers:s.answers+x.answers,hits:s.hits+x.hit,samples:s.samples+x.samples}),{answers:0,hits:0,samples:0});
 const outcome=n=>n==null?'Thiếu nội dung trả lời':n?'Có nhắc · '+number(n)+' lần':'Không nhắc';
 const codes={reserved:'Đã giữ lượt',failed:'Lỗi nguồn',answer:'Có câu trả lời',no_answer:'Thiếu nội dung'};
 const controls=panel('Thu thập và hạn mức',`<p>${b.budget.configured?'Đã cấu hình API.':'Chờ khóa SerpApi và hạn mức máy chủ.'} Toàn hệ thống đã giữ ${number(b.budget.used)}/${number(b.budget.cap)} lượt hôm nay, theo giờ Việt Nam. Mỗi câu hỏi có thể dùng một lượt/ngày, kể cả khi nguồn lỗi.</p>
 <form id="visConsent" class="toolbar"><label><input name="enabled" type="checkbox" ${m.paid_enabled?'checked':''}> Cho phép gửi câu hỏi đến SerpApi hằng ngày và sử dụng lượt từ tài khoản đã cấu hình</label><button class="btn soft">Lưu lựa chọn</button></form>
 <div class="marketActions">${m.paid_enabled&&b.budget.configured&&b.budget.remaining?button('Chạy một lượt hôm nay','vis-run',m.id,'blue'):''}</div>
 ${b.attempt?'<p>Lần chạy gần nhất · '+dayText(b.attempt.budget_day)+' · '+esc(codes[b.attempt.status]||b.attempt.status)+' '+esc(b.attempt.detail||'')+'</p>':''}
 <form id="visImport" class="toolbar"><label>Phản hồi JSON gốc từ SerpApi · Google AI Mode<input name="file" type="file" accept=".json,application/json" required></label><button class="btn soft">Nhập phản hồi</button></form>`);
 const evidence=b.rows.map(r=>[localized(r.observed_at),esc(outcome(r.mentions)),esc(r.excerpt||'—'),
   r.citations.length?r.citations.map(c=>'<a href="'+esc(c.url)+'" target="_blank" rel="noopener noreferrer">'+esc(c.title)+'</a>').join('<br>'):'—',
   esc((r.origin==='api'?'API · ':'Tệp nhập · ')+r.source_id)]);
 const summary=panel(m.brand,'<p>'+esc(m.query_text)+' · '+esc(m.language)+' · '+esc(countryNames[b.country])+(m.aliases.length?' · '+esc(m.aliases.join(', ')):'')+'</p>'+
  '<p><strong>'+number(totals.hits)+' / '+number(totals.answers)+'</strong> câu trả lời có nhắc tên'+(totals.answers?' ('+number(Math.round(100*totals.hits/totals.answers))+'%)':'')+'. Có '+number(totals.samples-totals.answers)+' mẫu thiếu nội dung.</p>'+
  table(['Ngày quan sát','Mẫu nguồn','Có nội dung','Có nhắc tên'],b.history.map(r=>[dayText(r.day),number(r.samples),number(r.answers),number(r.hit)])),selector);
 return summary+panel('Bằng chứng gần nhất',table(['Lúc nguồn trả lời','Kết quả','Đoạn trả lời','Nguồn AI trích dẫn','Mã nguồn'],evidence)+
 '<p>Hiển thị tối đa 50 bằng chứng gần nhất trong khoảng chọn. Tỷ lệ chỉ tính trên câu trả lời đọc được của Google AI Mode cho đúng câu hỏi, thị trường và ngôn ngữ.</p>')+controls+create;
}
document.addEventListener('change',async e=>{
 if(state.page!=='visibility')return;
 if(e.target.dataset.field==='vis-monitor'){visSelected=e.target.value;await load();}
 if(e.target.dataset.field==='vis-span'){visSpan=Number(e.target.value);await load();}
});
document.addEventListener('submit',async e=>{
 const f=e.target;if(!['visCreate','visConsent','visImport'].includes(f.id))return;
 e.preventDefault();const input=new FormData(f),id=detail.visibility?.id;
 await mutate(async()=>{
  if(f.id==='visCreate'){
   const aliases=String(input.get('aliases')).split(',').map(x=>x.trim()).filter(Boolean);
   const r=await call('visibility-create',{brand:input.get('brand'),term:input.get('term'),language:input.get('language'),aliases},true);
   visSelected=r.id;toast('Đã lưu câu hỏi.');
  }else if(f.id==='visConsent'){
   await call('visibility-opt-in',{monitorId:id,enabled:input.has('enabled')},true);toast('Đã lưu lựa chọn thu thập.');
  }else{
   const file=input.get('file');if(file.size>700000)throw Error('Tệp vượt 700 KB.');
   let raw;try{raw=JSON.parse(await file.text());}catch{throw Error('Không đọc được JSON.');}
   const result=await call('visibility-import',{monitorId:id,raw},true);toast('Đã nhập phản hồi '+result.sourceId+'.');
  }
 });
});
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act="vis-run"]');if(!el||state.page!=='visibility')return;
 await mutate(async()=>{const r=await call('visibility-collect',{monitorId:el.dataset.arg},true);toast(r.detail||'Đã lưu kết quả từ nguồn.');});
});
