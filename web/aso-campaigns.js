const asoSelection={campaignId:'',market:'',focusTerm:'',period:'30'};
function asoLinkSelection(){
 const p=new URLSearchParams(location.hash.slice(1));
 if(p.get('p')==='aso'&&p.has('campaign')){
  asoSelection.campaignId=p.get('campaign');asoSelection.market=p.get('c')||'';
 }
}
function asoUpdateLink(){
 if(state.page!=='aso')return;
 const p=new URLSearchParams(location.hash.slice(1));p.set('p','aso');
 if(asoSelection.campaignId)p.set('campaign',asoSelection.campaignId);
 if(asoSelection.market)p.set('c',asoSelection.market);else p.delete('c');
 history.replaceState(null,'','#'+p);
}
asoLinkSelection();
window.addEventListener('popstate',asoLinkSelection);
const asoParams=()=>({...asoSelection,day:''});
const asoButton=(label,action,arg='',cls='')=>button(label,'aso-'+action,arg,cls);
function asoHeader(){
 return '<div class="liveHead"><div><h1>Theo dõi từ khóa ASO</h1><span class="statusMsg">Hạng tìm kiếm theo app, từ khóa và thị trường</span></div>'+asoButton('Tạo nhóm theo dõi','new','','blue')+'</div>';
}
const asoCell=(p,id)=>p?(p.ranks[id]!=null?'#'+p.ranks[id]:p.depth?'Ngoài '+p.depth:'Mẫu trống'):'Chưa quét';
function asoChart(board,c){
 const snapshots=new Map(board.history.map(p=>[p.day,p])),events=new Set(board.events.map(e=>e.day));
 const bars=[];
 for(let i=0;i<board.period;i++){
  const day=new Date(Date.parse(board.since+'T00:00:00Z')+i*86400000).toISOString().slice(0,10);
  const p=snapshots.get(day),rank=p?.ranks[c.appId],change=events.has(day);
  const height=rank?Math.max(4,Math.round(82*(31-Math.min(rank,30))/30)):3;
  const color=rank?'#2854cd':p?'#b56316':'#c7ccd5';
  const title=dayText(day)+' · '+asoCell(p,c.appId)+(change?' · thay đổi trang ứng dụng':'');
  bars.push('<span role="img" aria-label="'+esc(title)+'" title="'+esc(title)+'" style="width:100%;min-width:4px;height:'+height+'px;background:'+color+';border-bottom:'+(change?'3px solid #ba381f':'0')+'"></span>');
 }
 return '<div style="display:grid;grid-template-columns:repeat('+board.period+',minmax(4px,1fr));gap:2px;height:90px;align-items:end;overflow-x:auto" aria-label="Biểu đồ hạng tìm kiếm">'+bars.join('')+'</div><small>'+dayText(board.since)+' – '+dayText(board.day)+' · Xanh: hạng trong mẫu (cao nhất #1). Cam: đã quét, app ngoài mẫu. Xám: chưa quét. Chân đỏ: ngày thấy trang thay đổi.</small>';
}
function asoView(){
 const b=detail.aso;
 if(!b)return msg('Đang tải nhóm theo dõi.');
 const c=b.campaigns.find(x=>x.id===b.selected);
 if(!c)return panel('Nhóm theo dõi đầu tiên','<p>Chọn một app, đối thủ, từ khóa và các thị trường. Lịch thu thập của TAKI sẽ ghi lại vị trí tìm kiếm từng ngày.</p>'+asoButton('Chọn app và từ khóa','new','','blue'));
 const controls='<div class="toolbar">'+select('aso-campaignId','Nhóm theo dõi',b.campaigns.map(x=>[x.id,x.name]),c.id)+
  select('aso-market','Thị trường',c.markets.map(v=>[v,countryNames[v]||v]),b.country)+select('aso-period','Khoảng theo dõi',[['7','7 ngày'],['30','30 ngày'],['90','90 ngày']],String(b.period))+'</div>';
 const appLabel=id=>b.appTitles?.[id]||id;
 const top=panel(c.name,controls+'<p>'+esc(storeNames[c.store])+' · App '+esc(appLabel(c.appId))+' · '+c.peers.length+' đối thủ · '+c.terms.length+' từ khóa · '+c.markets.length+' thị trường · '+(c.active?'Đang theo lịch':'Đã tạm dừng')+'</p>',asoButton('Sửa nhóm','edit'));
 const pace=b.sourcePacing||{}, failures=pace.failures||[];
 const termsToday=b.matrix.filter(row=>row.current?.day===b.day).length;
 const tracking=panel('Dữ liệu ngày '+dayText(b.day)+' · '+esc(b.country),
  '<p><strong>'+termsToday+'/'+c.terms.length+'</strong> từ khóa đã quét · <strong>'+(pace.listingIds||[]).length+'/'+(1+c.peers.length)+'</strong> hồ sơ đã ghi.</p>'+
  (pace.state==='cooldown'?'<p>'+esc(pace.reason)+' TAKI tạm dừng quét cửa hàng đến '+esc(new Date(pace.retryAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}))+' (giờ Việt Nam).</p>':'')+
  (failures.length?'<details><summary>'+failures.length+' lượt còn lỗi</summary>'+table(['Thị trường','Hạng mục','Nguyên nhân'],failures.map(f=>[esc(f.country),esc(f.item),esc(f.reason)]))+'</details>':''));
 const matrix=panel('Thứ hạng gần nhất',table(['Từ khóa','Ngày quét', appLabel(c.appId),...c.peers.map(appLabel),'Đối thủ vượt lên'],b.matrix.map(m=>[asoButton(m.term,'term',m.term,'link'),dayText(m.current?.day),asoCell(m.current,c.appId),...c.peers.map(id=>asoCell(m.current,id)),m.alerts.length?m.alerts.map(id=>esc(appLabel(id))).join(', '):'—'])));
 const history=panel('Lịch sử theo từ khóa',select('aso-focusTerm','Từ khóa',c.terms.map(v=>[v,v]),b.term)+'<p>'+esc(b.term)+' · '+b.history.length+' ngày có quan sát trong '+b.period+' ngày.</p>'+asoChart(b,c)+
 '<details><summary>Quan sát và nguồn theo ngày</summary>'+table(['Ngày','Độ sâu',appLabel(c.appId),...c.peers.map(appLabel),'Mã bằng chứng'],b.history.slice().reverse().map(p=>[dayText(p.day),p.depth,asoCell(p,c.appId),...c.peers.map(id=>asoCell(p,id)),esc(p.id)]))+'</details>'+
 (b.alerts.length?'<h3>Cảnh báo vượt hạng</h3>'+table(['Đối thủ','Ngày trước','Ngày vượt lên'],b.alerts.slice().reverse().map(e=>[esc(e.peer),dayText(e.before),dayText(e.day)])):''),
 c.active?asoButton('Quét từ khóa này','scan','','soft'):'');
 const gaps=panel('Từ khóa của đối thủ','<p>Đối chiếu '+b.researched+' truy vấn gần nhất đã có ở '+esc(b.country)+' trong 30 ngày. TAKI cũng luân phiên kiểm tra tối đa hai cụm mới mỗi ngày và thị trường, lấy từ tên đối thủ đã quan sát trước hôm nay. Ưu tiên từ khóa có đối thủ xuất hiện và app mục tiêu ở ngoài mẫu.</p>'+
 table(['Từ khóa','Ngày','App','Hạng đối thủ tốt nhất','Độ khó ước tính','Tiềm năng ước tính','Ưu tiên','Theo dõi'],b.candidates.map(k=>[esc(k.term),dayText(k.day),k.rank?'#'+k.rank:'Ngoài '+k.depth,'#'+Math.min(...k.peerRanks),k.difficulty+'/100',k.potential+'/100',k.priority+'/100',k.tracked?'Đã theo dõi':asoButton('Thêm','add',k.term,'link')]))+
 '<details><summary>Công thức</summary><p>Độ khó là tỷ lệ tiêu đề trong tối đa 10 kết quả đầu chứa các thành phần từ khóa. Tiềm năng dựa trên hạng đối thủ tốt nhất (55%) và tỷ lệ đối thủ có mặt (45%). Điểm ưu tiên gộp tiềm năng với độ khó và giảm 40% khi app đã có mặt. Lưu lượng tìm kiếm thực tế cần dữ liệu riêng.</p></details>'+
 (b.seeds.length?'<h3>Cụm từ trong tên đối thủ, chờ quét kiểm chứng</h3><div class="choices">'+b.seeds.map(s=>asoButton('Thêm “'+s.term+'”','add',s.term,'soft')).join('')+'</div>':''));
 const metric=x=>x.mean==null?'— ('+x.ranked+'/'+x.observed+')':x.mean.toLocaleString('vi-VN')+' ('+x.ranked+'/'+x.observed+')';
 const impacts=panel('Biến động sau khi sửa trang ứng dụng','<p>Từ khóa '+esc(b.term)+'. So hạng trung bình trước và sau ngày lần đầu quan sát thay đổi. Số trong ngoặc là ngày app có hạng / ngày đã quét. Các yếu tố khác cũng có thể ảnh hưởng kết quả.</p>'+
 (b.events.length?b.events.map(e=>'<details><summary>'+dayText(e.day)+' · '+e.changes.map(f=>esc(f.label)).join(', ')+'</summary><p>Mốc trang trước đó: '+dayText(e.previousDay)+'</p>'+table(['Cửa sổ','Trước','Sau','Tăng/giảm hạng','Thời gian'],e.windows.map(w=>[w.windowDays+' ngày',metric(w.pre),metric(w.post),delta(w.delta),w.elapsed?'Đã qua cửa sổ':'Đang tích lũy']))+'</details>').join(''):msg('Cần hai mốc trang ứng dụng có thay đổi và các ngày quét từ khóa trước/sau để đo.')),c.active?asoButton('Lấy mốc trang hôm nay','listing','','soft'):'');
 return '<div class="scApp">'+top+tracking+matrix+history+gaps+impacts+'</div>';
}
let asoEditing=null;
function asoForm(c=null){
 asoEditing=c;
 const options=Object.entries(storeNames).map(([k,v])=>'<option value="'+k+'" '+(k===(c?.store||state.store)?'selected':'')+'>'+esc(v)+'</option>').join('');
 dialogForm(c?'Sửa nhóm theo dõi':'Tạo nhóm theo dõi',
  field('Tên nhóm','name',c?.name||'','text',100)+'<label>Cửa hàng<select name="store">'+options+'</select></label>'+
  field('Mã app trên cửa hàng','appId',c?.appId||'','text',200)+'<label>Mã đối thủ cùng cửa hàng, cách nhau bằng dấu phẩy (tối đa 8)<textarea name="peers">'+esc(c?.peers.join(', ')||'')+'</textarea></label>'+
  field('Mã thị trường, ví dụ VN, US (tối đa 8)','markets',c?.markets.join(', ')||state.country,'text',60)+
  field('Từ khóa, mỗi dòng một cụm (tối đa 40)','terms',c?.terms.join('\n')||'','textarea',5000)+
  '<label><input type="checkbox" name="active" '+(!c||c.active?'checked':'')+'> Bật lịch quét mỗi ngày</label>','asoCampaignForm');
}
document.addEventListener('submit',async e=>{
 if(e.target.id!=='asoCampaignForm')return;
 e.preventDefault();
 const values=Object.fromEntries(new FormData(e.target)),split=v=>v.split(/[,\n]/).map(x=>x.trim()).filter(Boolean);
 const body={name:values.name,store:values.store,appId:values.appId.trim(),markets:split(values.markets),peers:split(values.peers),terms:values.terms.split('\n').map(v=>v.trim()).filter(Boolean),active:values.active==='on',day:''};
 if(asoEditing)Object.assign(body,{campaignId:asoEditing.id,revision:asoEditing.revision});
 await mutate(async()=>{const r=await call('aso-save',body,true);Object.assign(asoSelection,{campaignId:r.id,market:'',focusTerm:''});asoUpdateLink();},()=>$('#dialog').close());
});
document.addEventListener('change',async e=>{
 const key=e.target.dataset.field;
 if(!key?.startsWith('aso-'))return;
 asoSelection[key.slice(4)]=e.target.value;
 if(key==='aso-campaignId')Object.assign(asoSelection,{market:'',focusTerm:''});
 asoUpdateLink();
 await load();
});
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-act^="aso-"]');if(!el||pending)return;
 const action=el.dataset.act.slice(4),arg=el.dataset.arg,b=detail.aso;
 if(action==='new'){asoForm();return;}
 const c=b?.campaigns.find(v=>v.id===b.selected);
 if(!c)return;
 if(action==='edit'){asoForm(c);return;}
 if(action==='term'){asoSelection.focusTerm=arg;await load();return;}
 if(action==='add'){await mutate(()=>call('aso-save',{...c,campaignId:c.id,terms:[...new Set([...c.terms,arg])],day:''},true),()=>toast('Đã thêm từ khóa vào lịch theo dõi.'));return;}
 if(action==='scan'||action==='listing')await mutate(()=>call('aso-'+action,{store:c.store,country:b.country,term:b.term,appId:c.appId,day:''},true),()=>toast('Đã kiểm tra mốc quan sát hôm nay.'));
});
