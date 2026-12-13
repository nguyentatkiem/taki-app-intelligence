// Storefront IDs are never inferred from translated display names.
const regions = {
 VN:['Việt Nam','vi'], US:['Hoa Kỳ','en'], JP:['Nhật Bản','ja'], KR:['Hàn Quốc','ko'],
 TH:['Thái Lan','th'], ID:['Indonesia','id'], SG:['Singapore','en'], MY:['Malaysia','ms'],
 PH:['Philippines','en'], IN:['Ấn Độ','en'], AU:['Úc','en'], NZ:['New Zealand','en'],
 GB:['Anh','en'], CA:['Canada','en'], DE:['Đức','de'], FR:['Pháp','fr'], IT:['Ý','it'],
 ES:['Tây Ban Nha','es'], NL:['Hà Lan','nl'], BE:['Bỉ','nl'], CH:['Thụy Sĩ','de'],
 SE:['Thụy Điển','sv'], PL:['Ba Lan','pl'], PT:['Bồ Đào Nha','pt'], BR:['Brazil','pt'],
 MX:['Mexico','es'], AR:['Argentina','es'], CL:['Chile','es'], TR:['Thổ Nhĩ Kỳ','tr'],
 AE:['UAE','en'], SA:['Ả Rập Xê Út','ar'], ZA:['Nam Phi','en']
};
const categoryMap = {
 all:['Tổng hợp',null,'APPLICATION'], games:['Trò chơi',6014,'GAME'],
 photo:['Ảnh',6008,'PHOTOGRAPHY'], tools:['Tiện ích',6002,'TOOLS'],
 business:['Kinh doanh',6000,'BUSINESS'], education:['Giáo dục',6017,'EDUCATION'],
 productivity:['Năng suất',6007,'PRODUCTIVITY'], finance:['Tài chính',6015,'FINANCE'],
 entertainment:['Giải trí',6016,'ENTERTAINMENT'], social:['Mạng xã hội',6005,'SOCIAL'],
 lifestyle:['Phong cách sống',6012,'LIFESTYLE'], health:['Sức khỏe',6013,'HEALTH_AND_FITNESS'],
 music:['Âm nhạc',6011,'MUSIC_AND_AUDIO'], shopping:['Mua sắm',6024,'SHOPPING'],
 sports:['Thể thao',6004,'SPORTS'], books:['Sách',6018,'BOOKS_AND_REFERENCE'],
 travel:['Du lịch',6003,'TRAVEL_AND_LOCAL'], medicine:['Y tế',6020,'MEDICAL'],
 food:['Ăn uống',6023,'FOOD_AND_DRINK'], news:['Tin tức',6009,'NEWS_AND_MAGAZINES'],
 weather:['Thời tiết',6001,'WEATHER'], maps:['Bản đồ',6010,'MAPS_AND_NAVIGATION'],
 action:['Game hành động',7001,'GAME_ACTION'], adventure:['Game phiêu lưu',7002,'GAME_ADVENTURE'],
 board:['Game bàn cờ',7004,'GAME_BOARD'], card:['Game thẻ bài',7005,'GAME_CARD'],
 casual:['Game phổ thông',7003,'GAME_CASUAL'], casino:['Game casino',7006,'GAME_CASINO'],
 puzzle:['Game giải đố',7012,'GAME_PUZZLE'], racing:['Game đua xe',7013,'GAME_RACING'],
 rpg:['Game nhập vai',7014,'GAME_ROLE_PLAYING'], simulation:['Game mô phỏng',7015,'GAME_SIMULATION'],
 sportgame:['Game thể thao',7016,'GAME_SPORTS'], strategy:['Game chiến thuật',7017,'GAME_STRATEGY'],
 trivia:['Game đố vui',7018,'GAME_TRIVIA'], word:['Game từ vựng',7019,'GAME_WORD']
};
const collections={
 top_free:['Miễn phí','topfreeapplications','topselling_free'],
 top_paid:['Trả phí','toppaidapplications','topselling_paid'],
 top_grossing:['Doanh thu cao','topgrossingapplications','topgrossing']
};
const COUNTRIES=Object.fromEntries(Object.entries(regions).map(([code,place])=>[code,place[1]]));
function scopeOf(params) {
 const store=String(params.store??'ios'),country=String(params.country??'VN').toUpperCase();
 const category=String(params.category??'all'),collection=String(params.collection??'top_free');
 if(!STORES.includes(store)||!Object.hasOwn(regions,country)||!Object.hasOwn(categoryMap,category)||!Object.hasOwn(collections,collection)){
   throw problem(400,'Kiểm tra lại kho, thị trường, loại bảng và danh mục.');
 }
 return {store,country,collection,category};
}
function scopeKey(input){
 const {store,country,collection,category}=scopeOf(input);
 const base=store+'/'+country;
 return collection==='top_free'&&category==='all'?base:base+'/'+collection+'/'+category;
}
function scopeFields(input){
 const s=scopeOf(input);
 return [s.store,s.country,s.collection,s.category];
}
function sourceLabel(input){
 const s=scopeOf(input);
 if(s.store==='ios')return s.category==='all'&&s.collection!=='top_grossing'?'Apple Marketing Tools RSS':'Apple iTunes RSS';
 return s.category==='all'&&s.collection==='top_free'?'Google Play Top Free · APPLICATION':
  'Google Play · '+collections[s.collection][2]+' · '+categoryMap[s.category][2];
}
function requestedDepth(scope){return scope.store==='ios'?100:200;}
function parseGenreFeed(text,scope,endpoint){
 const feed=JSON.parse(text)?.feed;
 const id=feed?.id?.label;
 if(!id || new URL(id).pathname.toLowerCase()!==new URL(endpoint).pathname.toLowerCase()){
   throw problem(502,'Mã bảng Apple khác yêu cầu. Lượt này chưa được lưu.');
 }
 const time=Date.parse(feed.updated?.label);
 if(!Number.isFinite(time))throw problem(502,'Ngày nguồn Apple không hợp lệ.');
 const entries=Array.isArray(feed.entry)?feed.entry:feed.entry?[feed.entry]:[];
 const apps=entries.map(entry=>({
  id:entry.id?.attributes?.['im:id'],name:entry['im:name']?.label,
  publisher:entry['im:artist']?.label,image:entry['im:image']?.at(-1)?.label,
  genre:entry.category?.attributes?.label,released:entry['im:releaseDate']?.label?.slice(0,10)
 }));
 return {updated:new Date(time).toISOString(),rows:cleanRows('ios',apps)};
}
async function chartSource(input){
 const scope=scopeOf(input);
 const market=scope.country.toLowerCase(),depth=requestedDepth(scope);
 const [,appleSlug,googleSlug]=collections[scope.collection];
 const [,appleGenre,googleGenre]=categoryMap[scope.category];
 if(scope.store==='ios'){
   if(!appleGenre&&scope.collection!=='top_grossing'){
     const slug=scope.collection==='top_paid'?'top-paid':'top-free';
     const url=`https://rss.marketingtools.apple.com/api/v2/${market}/apps/${slug}/${depth}/apps.json`;
     return appleChart(await fetchSource(url),scope.country,slug);
   }
   const genre=appleGenre?'/genre='+appleGenre:'';
   const url=`https://itunes.apple.com/${market}/rss/${appleSlug}/limit=${depth}${genre}/json`;
   return parseGenreFeed(await fetchSource(url),scope,url);
 }
 const url=playHost+'?rpcids=vyAe2&source-path=%2Fstore%2Fapps&f.sid=-4178618388443751758&bl=boq_playuiserver_20220612.08_p0&authuser=0&soc-app=121&soc-platform=1&soc-device=1&_reqid=82003&rt=c&hl='+COUNTRIES[scope.country]+'&gl='+market;
 const body=getBodyForRequests({num:depth,category:googleGenre,collection:googleSlug});
 return playChart(await fetchSource(url,formPost(body)));
}
