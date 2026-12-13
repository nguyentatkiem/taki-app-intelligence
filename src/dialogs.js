let prevFocus,assistId,taskDraft,searchMode,searchText='',activeKey;
function notify(text){$('#toast').textContent=text;$('#toast').classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('visible'),2900)}
function openPanel(title,body,drawer=false){
 if(!modal)prevFocus=document.activeElement;
 modal=title;document.body.classList.add('locked');$('#float').innerHTML=`<div class="scrim ${drawer?'drawer':''}"><section role="dialog" aria-modal="true" aria-label="${e(title)}"><div class="dialogHead">${pp(e(title),ib('close','X','Đóng'))}</div><div class="dialogBody">${body}</div></section></div>`;
 ($('#float [autofocus]')||$('#float .icon'))?.focus({preventScroll:true})
}
function closePanel(){modal=null;$('#float').innerHTML='';document.body.classList.remove('locked','openNav');prevFocus?.focus?.({preventScroll:true});prevFocus=null}
const form=(id,body,label='Lưu')=>`<form id="${id}">${body}<div class="formEnd">${btn('Hủy','close')}<button type="submit" class="btn blue">${e(label)}</button></div></form>`,
 field=(title,n,v='',type='text',required=true,att='')=>`<label class="field">${title}${type==='area'?`<textarea name="${n}" maxlength="1200" ${required?'required':''} ${att}>${e(v)}</textarea>`:`<input name="${n}" type="${type}" value="${e(v)}" ${required?'required':''} ${att}>`}</label>`,choose=(title,n,opt,v)=>`<label class="field">${title}<select name="${n}">${opts(opt,v)}</select></label>`;
function search(mode){
 searchMode=mode;searchText='';openPanel(({search:'Tìm kiếm',addComp:'Thêm vào nhóm so sánh',addWatch:'Theo dõi ứng dụng',createTask:'Chọn ứng dụng để tạo cơ hội'})[mode]||'Chọn ứng dụng',`<label class="q">${I('Search')}<input type="search" id="searchInput" placeholder="Tên ứng dụng, mã hoặc nhà phát hành" autofocus autocomplete="off"></label><div id="suggest"></div>`);suggest()
}
function suggest(){
 let ls=all.filter(a=>!searchText?[28,107,213,330,416].includes(a.i):match([a.name,a.pub,appid(a)].join(' '),searchText)).slice(0,30);
 let names=searchMode==='search'&&searchText?pubs.filter(p=>match(p,searchText)).map(p=>btn(e(p),'pub:'+p,'Building2','link')).join(''):'';
 $('#suggest').innerHTML=`<div class="stack">${names}</div><small>${searchText?'Kết quả trong tất cả danh mục':'Ứng dụng gợi ý'}</small>`+(ls.length?ls.map(a=>`<button class="result" data-a="res:${a.i}">${icon(a)}<span><b>${a.name}</b><small>${a.pub} · ${cats[a.c]}</small></span><span class="fill"></span>${searchMode==='addComp'&&ids().includes(a.i)||searchMode==='addWatch'&&saved(a)?I('Check'):I('ChevronRight',15)}</button>`).join(''):empty())
}
function brief(a){if(db.off)return ai();let k=dominant(a);
 openPanel('Phân tích cơ hội',`<div class="stack">${appName(a,cats[a.c],54)}<small>${shops[state.shop]} · ${markets[state.country]} · ${date(state.day,true)}</small>${pill(I('Sparkles',14)+' AI mô phỏng · Cần kiểm chứng','soft')}
 <h3>Bằng chứng quan sát được</h3><div class="evidence"><strong>#${a.prev} → #${a.rank} ${delta(a.delta)}</strong><p>Hạng miễn phí · ${date(state.day+1)} đến ${date(state.day)}</p>${link('Xem lịch sử thứ hạng','app:'+a.i)}</div>
 <div class="evidence"><b>${insight(a)}</b><p>${num(feedback(a)[k]*2.5)}% trong mẫu 1–2 sao · 14 ngày</p>${link('Đọc các nhận xét gốc','evidence:'+a.i)}</div>
 <h3>Giả thuyết cần thử</h3><p>${actionIdeas[k]}</p>
 <div class="note">Tỷ lệ trên chỉ phản ánh nhóm nhận xét đã chọn. Không thể suy ra nguyên nhân thay đổi thứ hạng hay doanh thu.</div>${btn('Tạo cơ hội từ phân tích','task:'+a.i,'Plus','blue')}${btn('So sánh với đối thủ','compare:'+a.i,'Layers2')}</div>`,true)
}
function task(a,old){
 let k=topic>=0&&state.page===7?topic:dominant(a),t=taskDraft=old||{i:a.i,scope:scope(),date:date(state.day,true),day:state.day,k,proof:`${shops[state.shop]} · ${state.country} · ${cats[a.c]} · #${a.prev} → #${a.rank}. ${insight(a,k)}`,title:a.name+' · '+topics[k],idea:db.off?'':actionIdeas[k],status:0,owner:'Nhóm R&D',due:'2026-12-19',pass:'Ít nhất 7/10 người hoàn thành tác vụ.',stop:'Dừng nếu có dưới 4/10 người hoàn thành.'};
 let owners=['Nhóm R&D','Nhóm Marketing','Nguyễn Tất Kiểm'];let statusNames=['Lưu bản nháp','Giao kiểm chứng','Ghi nhận kết luận'];
 openPanel(old?'Hồ sơ cơ hội':'Tạo cơ hội sản phẩm',`<div class="evidence"><small>Bằng chứng · ${t.date}</small><p>${e(t.proof)}</p>${link('Xem nhận xét liên quan','source:'+t.i+':'+t.day+':'+t.k)}</div>`+form('taskForm',field('Tên cơ hội','title',t.title,'text',true,'maxlength="110"')+field('Giả thuyết và phép thử','idea',t.idea,'area')+choose('Trạng thái','status',statusNames.map((v,i)=>[i,v]),t.status)+choose('Người phụ trách mô phỏng','owner',owners.map(v=>[v,v]),t.owner)+field('Hạn kiểm chứng','due',t.due,'date')+field('Tiêu chí đạt','pass',t.pass)+field('Tiêu chí dừng','stop',t.stop)+`<div id="closure" ${t.status===2?'':'hidden'}>${field('Kết quả và lý do','result',t.result,'area',false)}${choose('Quyết định','verdict',['Thử bản mẫu','Theo dõi thêm','Dừng'].map(v=>[v,v]),t.verdict)}</div><small>Chỉ lưu trong trình duyệt này. Không gửi thông báo cho người thật.</small>`+(old?.logs||[]).map(l=>`<small>${e(l)}</small>`).join(''),'Lưu hồ sơ'),true)
}
function ai(){
 if(db.off)return openPanel('Trợ lý AI',empty('Mô phỏng AI đang tắt',link('Mở cài đặt','go:11')))
 let a=([3,7,6].includes(state.page)?cur():picks()[0])||cur();assistId=a.i;
 openPanel('Trợ lý AI',`<div class="aiIntro">${weave}${I('Sparkles',25)}<h2>Hôm nay nên xem gì?</h2><p>${desc()}</p></div><p class="muted">Trợ lý mô phỏng theo quy tắc. Chọn câu hỏi hoặc nhập tên ứng dụng trong dữ liệu mẫu.</p><div class="stack">${['App nào đang tăng nhanh?','Những app nào mới vào Top 50?','Phàn nàn về '+a.name,'Đề xuất phép thử cho '+a.name].map((m,i)=>btn(m,'ask:'+i,'Sparkles','prompt')).join('')}</div><div id="reply" aria-live="polite"></div><form id="chatForm"><div class="row"><input name="message" required maxlength="200" placeholder="Nhập câu hỏi..." aria-label="Câu hỏi"><button class="btn blue" aria-label="Gửi câu hỏi">${I('Send')}</button></div></form>`,true)
}
function answer(n,txt=''){
 let a=get(assistId),found=all.find(v=>norm(txt).includes(norm(v.name)));if(found)a=found;
 if(n===-1)n=/doanh thu|lượt tải|download|revenue|doanh số/i.test(txt)?4:/phàn nàn|nhận xét|review|đánh giá/i.test(txt)?2:/thử|cơ hội/i.test(txt)?3:/mới|top 50/i.test(txt)?1:/tăng|thứ hạng/i.test(txt)?0:found?5:6;
 let ls=ranked().filter(x=>ok(x,n?'new':'fast')).slice(0,4);
 let s=n<=1&&!found?`<b>${n?'Mới vào Top 50':'Tăng nhanh'} · ${date(state.day)}</b>${ls.map(v=>`<div class="listrow">${appName(v,'#'+v.prev+' → #'+v.rank)}<span class="fill"></span>${delta(v.delta)}</div>`).join('')}${link('Xem danh sách','signal:'+(n?'new':'fast'))}`:
 n===4?'Chưa có nguồn dữ liệu doanh thu hay lượt tải. Thứ hạng không đủ để ước tính hai chỉ số này.':
 n===6?'Tôi có thể tra cứu tên ứng dụng, xếp hạng, app mới vào Top 50, phàn nàn và phép thử. Hãy thử “Đánh giá Fox Island”.':
 `${appName(a)}<p>Hạng #${a.rank} · Hôm qua #${a.prev}. ${insight(a)} ${n===3?actionIdeas[dominant(a)]:''}</p>${link('Mở phân tích','brief:'+a.i)}`;
 $('#reply').innerHTML=`<div class="evidence">${s}</div>`;$('#chatForm').scrollIntoView({block:'nearest'})
}
function filtersModal(){openPanel('Bộ lọc và chia sẻ',form('filterForm',choose('Cửa hàng','shop',shops.map((v,i)=>[i,v]),state.shop)+choose('Thị trường','country',Object.entries(markets),state.country)+choose('Danh mục','cat',catOptions,state.cat)+choose('Ngày dữ liệu','day',range(7).map(j=>[j,date(j,true)]),state.day)+`<label class="row"><input type="checkbox" name="defaultSet"> Lưu làm bộ lọc mặc định</label>`,'Áp dụng')+`<div class="row">${btn('Sao chép liên kết','copy','Copy')}${link('Đặt lại','resetFilters')}</div>`)}
function alertUI(){let ls=watchList().filter(w=>w.scope===scope()).map(w=>get(w.i));openPanel('Tạo cảnh báo',ls.length?form('alertForm',choose('Ứng dụng theo dõi','i',ls.map(a=>[a.i,a.name]),ls[0].i)+choose('Khi thứ hạng','dir',[[1,'Tăng'],[-1,'Giảm']],1)+field('Số bậc tối thiểu','n',20,'number',true,'min="1" max="99"')+'<small>Chỉ hiện trong bản duyệt. Chi phí phát sinh 0 USD.</small>','Tạo quy tắc'):empty('Cần theo dõi ít nhất một app',pickApp('addWatch','Theo dõi app')))}
function info(){openPanel('Bản duyệt UX/UI',`<div class="stack">${brand}<p>12 màn hình tương tác sử dụng các ứng dụng, số liệu và phản hồi hư cấu. Bộ mẫu gồm bảng miễn phí của 10 danh mục, 3 thị trường và 2 kho.</p><p>Các phân tích AI là mô phỏng. Danh sách và công việc được lưu riêng trong trình duyệt nếu thiết bị cho phép.</p>${btn('Thử hành trình Fox Island','demo','ScanSearch','blue')}${btn('Tải bản ngoại tuyến','offline','Download')}${btn('Nguồn & vận hành','go:11','Settings2')}${link('Khôi phục dữ liệu mẫu','confirmReset')}</div>`)}

