// Standalone guided prototype. Never execute client-provided strings as JavaScript or HTML.
function buildStoryboard(topic,v,screens){
 const demo={name:v.name,promise:v.promise,screens,film:topic.key==='shortfilm',audience:v.audience};
 const jsonText=JSON.stringify(demo).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>Bản mẫu tương tác · TAKI</title><style>
*{box-sizing:border-box}body{margin:0;background:#eef3fb;color:#162644;font:16px/1.5 system-ui,sans-serif}
button,select{font:inherit;color:inherit;background:white;border:1px solid #d6e1ee;border-radius:12px;cursor:pointer;text-align:left;padding:12px 15px}
button:hover,select:hover{border-color:#3472e7;background:#f3f7ff}button:focus-visible,select:focus-visible{outline:3px solid #ef8526}
main{max-width:915px;margin:0 auto;padding:24px;display:grid;grid-template-columns:1.15fr 1fr;gap:24px}
article{background:white;border-radius:24px;padding:24px;box-shadow:0 10px 30px #23395b0c;border:1px solid #d9e3f1}
header{display:flex;align-items:center;gap:12px;font-weight:700;color:#1850bb;font-size:14px}
header span{display:grid;place-items:center;font-weight:800;font-size:20px;background:#1b5cea;color:white;width:33px;height:33px;border-radius:10px}
h1{font-size:25px;line-height:1.25;margin:22px 0 12px;letter-spacing:-.6px}h2{font-size:20px;margin:12px 0}p{margin:8px 0 14px}small{font-size:13px;color:#596c89}select{width:100%;margin:8px 0}
aside{padding:12px 2px}.title{font-size:13px;font-weight:bold;letter-spacing:.06em;color:#2059c0}.stage{padding:20px 17px;border-radius:16px;color:white;background:linear-gradient(140deg,#173982,#215eda);margin:14px 0;font-size:17px;line-height:1.6}
.actions{display:grid;gap:9px;margin-top:16px}.primary{background:#205ada;border-color:#205ada;color:white;font-weight:650;text-align:center}.primary:hover{background:#1749bd}
#result{padding:13px 15px;border-radius:12px;background:#e5f4ed;color:#165840;margin:8px 0}
nav{margin-top:17px;display:flex;gap:10px}nav button{font-size:14px;padding:8px 12px}
#asideBody{border-left:3px solid #8eafea;padding:0 14px;margin:17px 0;color:#314769}
@media(max-width:680px){main{display:block;padding:11px}article{padding:17px;border-radius:18px}aside{padding:18px 8px}h1{font-size:22px}}
</style></head><body><main><article><header><span>T</span><div id="name"></div></header><section aria-live="polite" id="panel"></section>
<nav><button id="back">Quay lại</button><button id="start">Làm lại</button></nav></article>
<aside><div class="title">TAKI · MÔ PHỎNG LUỒNG</div><h2>Thử từng màn hình</h2><label>Màn hình<select id="jump"></select></label><section id="asideBody"></section>
<small>Bản mẫu minh họa thao tác. Không dùng tài khoản, phim thật, máy chủ hay thanh toán. Dữ liệu thử chỉ tồn tại trong lần mở này.</small></aside></main>
<script>
const model=${jsonText};
const el=id=>document.getElementById(id), panel=el('panel'), jump=el('jump'), trail=[];
function node(tag,text,parent=panel,cls=''){const e=document.createElement(tag);e.textContent=text;e.className=cls;parent.appendChild(e);return e;}
function button(text,fn,parent,css=''){const b=node('button',text,parent,css);b.onclick=fn;}
const ids=model.screens.map(s=>s.id);
let current='S01',reply=null;
el('name').textContent=model.name;
model.screens.forEach(s=>{const o=node('option',s.id+' · '+s.title,jump);o.value=s.id;});
function go(id,save=true){
 if(!ids.includes(id))return;
 if(save&&id!==current)trail.push(current);
 current=id;jump.value=id;panel.replaceChildren();el('back').disabled=!trail.length;
 const s=model.screens.find(x=>x.id===id);
 node('h1',s.title);
 node('p',s.goal);
 const side=el('asideBody');side.replaceChildren();
 node('strong',id+' · '+s.priority+' · '+s.user,side);node('p',s.success,side);node('small',s.edge,side);
 const choices=['Chốt ngay bằng ưu đãi cuối ngày','Hỏi điều khách còn phân vân và xin phép làm rõ','Hẹn gọi lại khi chưa thống nhất thời điểm'];
 const feedback=['Khách có thể cảm thấy bị thúc ép. Thử tìm hiểu lý do trước khi nói về giá.','Bạn đã tạo cơ hội để khách nói rõ băn khoăn. Hãy xác nhận lại nhu cầu và đề nghị một bước nhỏ.','Chưa biết vì sao khách cần thời gian. Thử hỏi khách muốn nhận thêm thông tin gì.'];
 if(model.film&&id==='S02')node('div','Ca 01 · Khách đã nghe tư vấn khóa học và muốn suy nghĩ thêm.',panel,'stage');
 if(model.film&&id==='S03')node('div','Khách hàng · “Để anh suy nghĩ thêm đã, có gì anh nhắn lại.”',panel,'stage');
 if(id==='S04'){const r=node('div',model.film?(reply===null?'Hãy thử phản hồi ở màn trước.':feedback[reply]):'Kết quả mô phỏng đã sẵn sàng để đối chiếu.',panel);r.id='result';}
 if(id==='S07')node('div','Đề nghị minh họa · Không phát sinh giao dịch.',panel,'stage');
 const box=node('div','',panel,'actions');
 const link=(caption,target,style='')=>{if(ids.includes(target))button(caption,()=>go(target),box,style)};
 if(id==='S01'){link('Bắt đầu thử','S02','primary');link('Lịch sử','S05');link('Cài đặt dữ liệu','S06');link('Tiếp tục','S08');link('Hiển thị','S11');link('Góc quản lý','S12');}
 else if(id==='S02')link(model.film?'Mở tình huống':'Dùng dữ liệu mẫu','S03','primary');
 else if(id==='S03'&&model.film)choices.forEach((t,i)=>button(t,()=>{reply=i;go('S04')},box));
 else if(id==='S03')link('Mô phỏng hoàn tất','S04','primary');
 else if(id==='S04'){link('Làm lại tác vụ','S02','primary');link('Mở đề nghị mẫu','S07');link('Đánh giá phiên','S09');link('Xuất bản tóm tắt','S10');link('Tính năng riêng','S13');link('Về đầu','S01');}
 else if(id==='S05')link('Mở kết quả mẫu','S04','primary');
 else if(id==='S08')link('Khôi phục bản mẫu','S03','primary');
 else {link('Hoàn tất mô phỏng',s.next.split(' ')[0],'primary');}
}
jump.onchange=()=>go(jump.value);el('start').onclick=()=>{trail.length=0;reply=null;go('S01',false)};
el('back').onclick=()=>go(trail.pop()||'S01',false);go('S01',false);
</script></body></html>`;
}

