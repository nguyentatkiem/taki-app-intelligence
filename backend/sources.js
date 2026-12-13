const STORES = ['ios', 'android'];
const storeNames = { ios: 'App Store', android: 'Google Play' };
function problem(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}
function validId(store, value) {
  const id=String(value || '');
  if (!(store==='ios' ? /^\d{4,16}$/ : /^[\w]+(?:\.[\w]+)+$/).test(id) || id.length>200) throw problem(422,'Mã ứng dụng không hợp lệ.');
  return id;
}
function officialIcon(url) {
  try {const parsed=new URL(url); if(parsed.protocol==='https:' && /\.(mzstatic\.com|googleusercontent\.com|ggpht\.com)$/i.test(parsed.hostname)) return parsed.href;}catch{}
  return '';
}
function observedDay(timestamp) {
  return new Date(new Date(timestamp).getTime()+7*3600e3).toISOString().slice(0,10);
}
function previousDay(day) {
  return new Date(Date.parse(day+'T00:00:00Z')-86400e3).toISOString().slice(0,10);
}
async function fetchSource(url, options={}) {
  let response;
  try { response=await fetch(url,{...options,signal:AbortSignal.timeout(26000)}); }
  catch {throw problem(502,'Không kết nối được nguồn trong thời gian chờ.');}
  if (!response.ok) {
    const error=problem(502,'Nguồn trả về HTTP '+response.status+'.');
    error.sourceStatus=response.status;
    error.sourceRetryAfter=response.headers.get('Retry-After');
    throw error;
  }
  const body=await response.text();
  if(body.length>8e6) throw problem(502,'Phản hồi nguồn vượt giới hạn.');
  return body;
}
function unpackGoogle(text, rpc) {
  const lines=text.replace(/^\)\]\}'\s*/, '').trim().split('\n').filter(v=>v.startsWith('[['));
  for(const line of lines){
    const frame=JSON.parse(line).find(item=>item[0]==='wrb.fr' && item[1]===rpc);
    if(frame && typeof frame[2]==='string')return JSON.parse(frame[2]);
  }
  throw problem(502,'Google Play đổi định dạng phản hồi.');
}
function readPlayRow(row) {
  const item=row?.[0];
  return {id:item?.[0]?.[0], name:item?.[3], publisher:item?.[14], image:item?.[1]?.[3]?.[2],rating:item?.[4]?.[1]};
}
function cleanRows(store, entries) {
  if(!Array.isArray(entries)||!entries.length||entries.length>200)throw problem(502,'Nguồn trả về bảng trống hoặc sai độ sâu.');
  const seen=new Set();
  return entries.map((entry,index)=>{
    const id=validId(store,entry.id);
    if(seen.has(id)||typeof entry.name!=='string'||!entry.name.trim()) throw problem(502,'Dữ liệu nguồn có mã trùng hoặc thiếu tên.');
    seen.add(id);
    const rating=entry.rating;
    return {id,name:entry.name.trim().slice(0,300),rank:index+1,publisher:String(entry.publisher||'').slice(0,300),
      image:officialIcon(entry.image),rating:typeof rating==='number'&&rating>=0&&rating<=5?rating:null,
      genre:String(entry.genre||'').slice(0,100),released:/^\d{4}-\d{2}-\d{2}$/.test(entry.released)?entry.released:null};
  });
}
function appleChart(text, country, slug='top-free') {
  const {feed}=JSON.parse(text);
  if(feed?.country?.toUpperCase()!==country||!Array.isArray(feed.results)||!feed.id?.includes('/apps/'+slug+'/'))throw problem(502,'Apple trả về sai thị trường hoặc loại bảng.');
  const stamp=Date.parse(feed.updated);
  if(!Number.isFinite(stamp))throw problem(502,'Thiếu thời điểm cập nhật của Apple.');
  return {updated:new Date(stamp).toISOString(),rows:cleanRows('ios',feed.results.map(a=>({id:a.id,name:a.name,publisher:a.artistName,image:a.artworkUrl100,genre:a.genres?.[0]?.name,released:a.releaseDate})))};
}
function playChart(text){
  const block=unpackGoogle(text,'vyAe2');
  const rows=block?.[0]?.[1]?.[0]?.[28]?.[0];
  return {updated:null,rows:cleanRows('android',Array.isArray(rows)?rows.map(readPlayRow):[])};
}
const playHost='https://play.google.com/_/PlayStoreUi/data/batchexecute';
const formPost=body=>({method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},body});
function parsePlaySearch(text){
  // Port of the ds:4 and featured-card mappings in google-play-scraper/lib/search.js.
  for(const script of text.match(/>AF_initDataCallback[\s\S]*?<\/script/g)||[]){
    if(!/key:\s*'ds:4'/.test(script))continue;
    const value=script.match(/data:([\s\S]*?),\s*sideChannel:\s*\{\}\}\);<\//);
    if(!value)break;
    const sections=JSON.parse(value[1])?.[0]?.[1];
    if(!Array.isArray(sections))break;
    const regular=sections.find(s=>Array.isArray(s?.[22]?.[0]))?.[22]?.[0]||[];
    const results=regular.map(readPlayRow);
    const exact=sections.map(s=>s?.[23]).find(s=>s?.[16]?.[3]?.[12]?.[0]?.[0]);
    if(exact){
      const id=exact[16][3][12][0][0];
      if(!results.some(a=>a.id===id))results.unshift({id,name:exact[16][2][0][0]});
    }
    if(!results.length && sections.length)throw problem(502,'Chưa xác minh được cấu trúc danh sách tìm kiếm Google Play.');
    return results.slice(0,30);
  }
  throw problem(502,'Chưa đọc được kết quả tìm kiếm Google Play.');
}
async function fetchKeyword(scope,term) {
  const country=scope.country.toLowerCase();let list;
  if(scope.store==='ios'){
    const query=new URLSearchParams({term,country,entity:'software',limit:'30'});
    const data=JSON.parse(await fetchSource('https://itunes.apple.com/search?'+query));
    if(!Array.isArray(data.results))throw problem(502,'Apple trả về kết quả tìm kiếm không hợp lệ.');
    list=data.results.map(a=>({id:String(a.trackId),name:a.trackName}));
  } else {
    const query=new URLSearchParams({q:term,c:'apps',gl:country,hl:COUNTRIES[scope.country]});
    list=parsePlaySearch(await fetchSource('https://play.google.com/store/search?'+query));
  }
  return list.map((a,i)=>({id:validId(scope.store,a.id),name:String(a.name).slice(0,300),rank:i+1}));
}
// From the rankOf closure in Riley Gray's ASO Tracker.
function rankOf(results, storeId) {
  const i = results.findIndex((r) => r.id === storeId);
  return i === -1 ? null : i + 1;
}
function scrub(text){return String(text||'').slice(0,2200).replace(/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/gi,'[email]').replace(/(?:\+?\d[\s().-]*){9,14}/g,'[số liên hệ]').trim().slice(0,1200);}
async function fetchReviews(scope,id){
  const market=scope.country.toLowerCase(); let list;
  if(scope.store==='ios'){
    const feed=JSON.parse(await fetchSource('https://itunes.apple.com/'+market+'/rss/customerreviews/page=1/id='+id+'/sortby=mostrecent/json')).feed;
    if(!feed||!feed.id)throw problem(502,'Nguồn đánh giá Apple không hợp lệ.');
    list=(feed.entry||[]).filter(r=>r['im:rating']?.label).map(r=>({id:r.id?.label,stars:Number(r['im:rating'].label),text:r.content?.label,at:r.updated?.label}));
  }else{
    const query=[null,[2,2,[50],null,[null,null,null,null,null,null,null,null,null]],[id,7]];
    const body='f.req='+encodeURIComponent(JSON.stringify([[['oCPfdb',JSON.stringify(query),null,'generic']]]));
    const data=unpackGoogle(await fetchSource(playHost+'?rpcids=oCPfdb&hl='+COUNTRIES[scope.country]+'&gl='+market,formPost(body)),'oCPfdb');
    list=(data?.[0]||[]).map(r=>({id:r[0],stars:r[2],text:r[4],at:r[5]?.[0]?new Date(r[5][0]*1000).toISOString():null}));
  }
  return cleanReviews(list);
}
function cleanReviews(list){
  const seen=new Set();
  return list.filter(r=>{if(!r.id||!r.text||seen.has(r.id)||!Number.isInteger(r.stars)||r.stars<1||r.stars>5)return false;seen.add(r.id);return true}).slice(0,50).map(r=>({id:String(r.id).slice(0,160),stars:r.stars,text:scrub(r.text),at:r.at}));
}
