'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s)), e=s=>String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])),
range=n=>Array.from({length:n},(_,i)=>i),num=n=>n.toLocaleString('vi-VN'),pad=n=>String(n).padStart(2,'0'),date=(t=0,year=false)=>{let d=new Date(Date.UTC(2026,11,12-t));return pad(d.getUTCDate())+'/'+pad(d.getUTCMonth()+1)+(year?'/'+d.getUTCFullYear():'')},norm=v=>v.toLocaleLowerCase('vi').trim().normalize('NFC'),match=(v,q)=>norm(v).includes(norm(q)), storeKey='taki-ui-1201';
function load(){try{return JSON.parse(localStorage.getItem(storeKey))||{}}catch{return {}}}
let db=load(), state, rows, all, historyData, seed, modal=null, timer, pageSize=15, query='', stars=0, topic=-1, groupPub='', keywordMode='all', filt='all', keyChosen='', notice='', adminTab=0, detailTab=0, watchTab=0, period=14, plotType='chart', graphLines=[true,true], sort='rank', asc=1;
const cats=['Trò chơi','Ảnh & video','Năng suất','Giáo dục','Sức khỏe','Giải trí','Tài chính','Mua sắm','Du lịch','Âm nhạc'], markets={VN:'Việt Nam',US:'Hoa Kỳ',JP:'Nhật Bản'}, shops=['App Store','Google Play'],pages=['overview','charts','trends','apps','compare','publishers','keywords','reviews','watches','opportunities','reports','admin'],titles=['Tổng quan thị trường','Bảng xếp hạng','Xu hướng','Hồ sơ ứng dụng','So sánh đối thủ','Nhà phát hành','Từ khóa ASO','Phân tích đánh giá','Theo dõi & cảnh báo','Cơ hội sản phẩm','Bản tin & báo cáo','Nguồn & vận hành'],navIcons=['LayoutDashboard','Trophy','TrendingUp','AppWindow','Layers2','Building2','KeyRound','MessagesSquare','Bookmark','Lightbulb','Newspaper','Settings2'], colors=['#255ef5','#f48939','#9454ee','#13ae99','#eb5585'], topics=['Quảng cáo','Hiệu năng','Mức phí','Tính năng','Trải nghiệm'], labels=['Ứng dụng tăng hạng','Ứng dụng giảm hạng','Mới vào Top 50','Tăng nhanh'], categories=['all','up','down','new','fast','out','young','low','saved'], filters=['Tất cả','Tăng hạng','Giảm hạng','Mới vào Top 50','Tăng nhanh','Rời Top 50','Dưới 90 ngày','Dưới 3,5 sao','Đã theo dõi'];
const featured={28:['Fox Island','Amber Studio',0],107:['Prism Camera','Luma Labs',1],213:['Orbit Focus','Orbit Works',2],330:['Lingua Pop','Tulip Learning',3],416:['Flow Pilates','Pine Health',4],501:['Nova Shorts','Luma Labs',5],0:['Sky Racers','Polar Play',6],1:['Tiny Farm','Amber Studio',7],2:['Gem Cascade','Pixel Harbor',8],3:['Ocean Quest','Wave Arcade',9],4:['Fire Dash','Ember Team',10],5:['Pocket Cat','Mint Kit',11],6:['Dream Tales','Pixel Harbor',2],7:['Peak Valley','Amber Studio',4],8:['Fruit Studio','Mint Kit',3],9:['Knight Run','Polar Play',5],10:['Moon Castle','Polar Play',8],11:['Magic Trail','Ember Team',10],12:['Puzzle Town','Pixel Harbor',6],13:['Flora Quest','Wave Arcade',7],14:['Fruit Rush','Mint Kit',3],15:['Rocket World','Polar Play',9],16:['Drop Saga','Pixel Harbor',11],17:['Wings of Fire','Ember Team',10],18:['Penguin Bay','Wave Arcade',4],19:['Craft Home','Amber Studio',7],20:['My Little Sky','Mint Kit',1],21:['Maze Kingdom','Ember Team',5],22:['Night Tales','Pixel Harbor',2],23:['Hero Quest','Wave Arcade',6],24:['Sugar Spin','Mint Kit',3],25:['Rally Rush','Polar Play',6],26:['Castle Defense','Ember Team',5],27:['Valley Harvest','Amber Studio',7],29:['Tropic Gem','Pixel Harbor',8]};
const names='Aiko Atlas Aura Bloom Alto Breeze Breezeo Blue Brio Coral Cosmo Dot Echo Elio Fable Flare Glint Halo Indie Iris Juno Kiko Lime Lumi Mellow Mira Moss Muse Nemo Neon Nori Nox Ocean Olive Onyx Oriel Pavo Pine Plum Polar Rain Reef Rise Ruby Silk Sky Solar Spark Star Stone Sun Terra Tide Tiny Ultra Vista Wave Wild Wind Zen'.split(' '),suffix='Quest Edit Plan Learn Fit Cinema Money Market Trip Beats'.split(' '),pubs=['Polar Play','Ember Team','Amber Studio','Pixel Harbor','Luma Labs','Mint Kit','Wave Arcade','Orbit Works','Dawn Mobile','Pine Health','Tulip Learning','Cove Digital','Atom Plus','Cloud Studio'];
const catalog=range(1000).map(i=>{let c=Math.floor(i/100),[name,pub,art]=featured[i]||[names[(i*7)%names.length]+' '+suffix[c]+(i%100>=60?' Pro':''),pubs[(i*7+Math.floor(i/9))%14],(i*7+c)%12];return {i,c,name,pub,art,rate:i===28?4.6:Math.round(10*(i%23===12?3.2:3.9+((i*29+8)%11)/10))/10,ratings:1200+((i+6)*3679)%87200,age:110+(i*17)%700,ver:`${1+i%6}.${i%9}.${(i*3)%8}`}})
function persist(){try{localStorage.setItem(storeKey,JSON.stringify(db))}catch{notify('Trình duyệt chỉ lưu trong phiên này.')}}
const defaults={page:0,shop:0,country:'VN',cat:-1,day:0,id:28};
function parse(){
 const p=new URLSearchParams(location.hash.slice(1)),n=(k,b,l,h)=>{let x=Number(p.get(k));return p.has(k)&&Number.isInteger(x)&&x>=l&&x<=h?x:b}
 state={page:Math.max(0,pages.indexOf(p.get('p'))),country:Object.hasOwn(markets,p.get('m'))?p.get('m'):'VN',shop:n('s',0,0,1),cat:n('c',-1,-1,9),day:n('d',0,0,6),id:n('i',28,0,999)};
 filt=categories.includes(p.get('f'))?p.get('f'):state.page===2?'fast':'all';topic=n('t',-1,-1,4);stars=n('r',0,0,5);groupPub=pubs.includes(p.get('b'))?p.get('b'):'';period=n('w',14,7,90);if(![7,14,30,90].includes(period))period=14
}
function url(p=state.page,over={}){let {country,shop,cat,day,id}={...state,...over},params=new URLSearchParams({p:pages[p],m:country,s:shop,c:cat,d:day,i:id,w:period});for(let k of ['f','t','r','b'])if(over[k]!=null)params.set(k,over[k]);return '#'+params}
const scope=()=>state.country+'-'+state.shop,desc=()=>[markets[state.country],shops[state.shop],cats[state.cat]||'Mọi danh mục',date(state.day,true)].join(' · '),get=i=>all[i],cur=()=>get(state.id), appid=a=>(state.shop?'com.demo.':'id')+(721790000+a.i),same=(x,a)=>x.i===a.i&&x.scope===scope(),watchList=()=>db.watch??=[{i:28,scope:'VN-0'},{i:107,scope:'VN-0'},{i:213,scope:'VN-0'}],saved=a=>watchList().some(x=>same(x,a)),ids=()=>db.comp??=[28,1,8],tasks=()=>db.tasks??=[],words=()=>[...(state.country==='VN'?['game offline','game nông trại','phiêu lưu','game giải đố','trò chơi dễ thương','xây dựng đảo','nuôi thú cưng','game nhập vai']:state.country==='US'?['island','offline games','farm','puzzle','adventure','pet game']:['ゲーム','どうぶつ','冒険','パズル','牧場','ねこ']),...(db.keys?.[scope()]||[])];
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function simulate(){
 seed=Object.keys(markets).indexOf(state.country)*2+state.shop;
 if(historyData?.seed!==seed){
 let hist=range(1000).map(()=>[]),r=rng(719+seed*71);
 for(let c=0;c<10;c++){
 let pos=range(100);if(seed)for(let n=0;n<100;n++){let j=Math.floor(r()*100);[pos[j],pos[n]]=[pos[n],pos[j]]}
 for(let d=0;d<98;d++){
 pos.forEach((v,k)=>hist[c*100+v].push(k+1));
 let used=new Set(),swap=(x,y)=>{used.add(x);used.add(y);[pos[x],pos[y]]=[pos[y],pos[x]]};
 if(seed===0&&d===0&&c<6){let a=[28,7,13,30,16,1][c];swap(a,a+39-c*2)}
 let crosses=[4,2,3,2,2,4,3,2,3,1,2,1,2,1][d%14]+(r()>.58?1:0),count=3+Math.floor(1.3*Math.sin(d*1.35)+1.1*Math.cos(d*.41)+r()*3);
 for(let j=0;j<count+crosses;j++){
 for(let h=0;h<30;h++){let len=20+Math.floor(r()*((d===0&&!seed)?9:18)),x=j<crosses?50-len+Math.floor(r()*len):Math.floor(r()*(50-len))+(r()>.5?50:0);if(!used.has(x)&&!used.has(x+len)){swap(x,x+len);break}}
 }
 for(let n=0;n<19+Math.floor(13*Math.sin(d+.8)+r()*9);n++){let x=Math.floor(r()*93),y=x+1+Math.floor(r()*7);if(!used.has(x)&&!used.has(y)&&!(x<50&&y>=50)){swap(x,y);if(y-x>1&&!used.has(x+1)&&r()>.4){swap(r()<(.5+.45*Math.cos(d))?x:y,x+1)}}}
 }
 }historyData={hist,seed}
 }
 all=catalog.map(a=>{let h=historyData.hist[a.i].slice(state.day),rank=h[0],prev=h[1];return {...a,h,rank,prev,delta:prev-rank,age:(a.i%11===3?82+a.i%8:a.age)-state.day}});
 rows=all.filter(a=>state.cat===-1||a.c===state.cat)
}
function ok(a,f,t=0){let x=a.h[t],y=a.h[t+1];return {up:y>x,down:y<x,new:y>50&&x<=50,out:y<=50&&x>50,fast:y-x>=20,young:a.age<90,low:a.rate<3.5,saved:saved(a)}[f]??true}
const ranked=(ls=rows)=>[...ls].sort((a,b)=>b.delta-a.delta||a.rank-b.rank||a.i-b.i),picks=()=>ranked().filter(a=>ok(a,'fast')).slice(0,3),stats=(f,d=0)=>rows.reduce((n,a)=>n+Number(ok(a,f,d)),0),feedback=a=>{let x=a.i+seed+state.day;return a.i===28&&!seed&&!state.day?[14,10,7,5,4]:[6+x%7,9+x%5,9-x%5,7,9-x%7]},dominant=a=>feedback(a).indexOf(Math.max(...feedback(a))),keywordRank=(a,i)=>i>=(state.country==='VN'?8:6)?null:(i===0&&seed===0&&state.day===0&&a.i===1)?3:1+(a.i*11+i*7+seed+state.day+(a.i===28?3:1))%30;
const actionIdeas=['Thử một phiên trải nghiệm liền mạch, chỉ hiện quảng cáo khi người dùng chủ động nhận thưởng.','Thử bản nhẹ trên máy cấu hình thấp và đo thời gian mở ứng dụng.','So sánh hai cách trình bày quyền lợi và chi phí trước khi đăng ký.','Cho người mới dùng thử tính năng được yêu cầu nhiều nhất.','Đo tỷ lệ hoàn thành tác vụ đầu tiên sau khi rút gọn hướng dẫn.'];
function insight(a,k=dominant(a)){return `${feedback(a)[k]}/40 đánh giá 1–2 sao nhắc đến ${topics[k].toLowerCase()}.`}

