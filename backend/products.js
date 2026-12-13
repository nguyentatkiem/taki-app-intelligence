// A store ID denotes a listing. Only a manually confirmed link joins two listings.
const productFields='id,ios_id,android_id,name,basis,country,confirmed_at,revoked_at';

function productPairIds(body){
 return {ios:validId('ios',body.iosId),android:validId('android',body.androidId)};
}
function productLinkId(value){
 if(typeof value!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value))throw problem(422,'Mã xác nhận ghép chưa hợp lệ.');
 return value;
}
async function productConfirm(db,scope,body){
 if(body.confirmed!==true)throw problem(422,'Hãy đối chiếu hai trang cửa hàng và xác nhận cùng một sản phẩm.');
 const pair=productPairIds(body),name=required(body.name,160,'tên sản phẩm'),basis=required(body.basis,480,'căn cứ xác nhận');
 const id=productLinkId(body.requestId);
 await sql(db,`INSERT OR IGNORE INTO product_links(id,ios_id,android_id,name,basis,country,confirmed_at)
  VALUES(?,?,?,?,?,?,?)`,id,pair.ios,pair.android,name,basis,scope.country,now()).run();
 const row=await sql(db,'SELECT '+productFields+' FROM product_links WHERE id=?',id).first();
 if(!row||row.revoked_at||row.ios_id!==pair.ios||row.android_id!==pair.android||row.name!==name||row.basis!==basis||row.country!==scope.country)
  throw problem(409,'Cặp hoặc mã ứng dụng đã được dùng. Tải lại danh sách để xem xác nhận hiện hành.');
 return row;
}
async function productRevoke(db,body){
 if(body.confirmed!==true)throw problem(422,'Cần xác nhận gỡ cặp.');
 const id=productLinkId(body.linkId);
 await sql(db,'UPDATE product_links SET revoked_at=? WHERE id=? AND revoked_at IS NULL',now(),id).run();
 const row=await sql(db,'SELECT id,revoked_at FROM product_links WHERE id=?',id).first();
 if(!row)throw problem(404,'Không tìm thấy cặp ứng dụng.');
 return row;
}
async function productDates(db,scope){
 return list(db,`SELECT DISTINCT data_day AS day FROM trending_charts
  WHERE country=? AND category=? AND collection=? ORDER BY data_day DESC LIMIT 365`,scope.country,scope.category,scope.collection);
}
async function productChart(db,scope,day){
 const chart=await findHead(db,scope,day);
 if(!chart)return {store:scope.store,chart:null,rows:[]};
 return {store:scope.store,chart:{id:chart.id,source:chart.source,day:chart.data_day,depth:chart.depth},
   rows:(await entries(db,chart.id)).map(({id,name,publisher,rank})=>({id,name,publisher,rank}))};
}
function productSuggestionTitle(name){return String(name||'').normalize('NFC').toLocaleLowerCase('vi').replace(/[^\p{L}\p{N}]+/gu,' ').trim();}
async function productIdentityMap(db,refs){
 const ids=[...new Set(refs)];
 if(!ids.length)return new Map();
 const byStore={ios:[],android:[]};
 for(const ref of ids){
  const [store,id]=ref.split('|');
  if(Object.hasOwn(byStore,store)&&id)byStore[store].push(id);
 }
 const rows=await list(db,`SELECT id,ios_id,android_id FROM product_links WHERE revoked_at IS NULL
  AND (ios_id IN (SELECT value FROM json_each(?)) OR android_id IN (SELECT value FROM json_each(?)))`,
  JSON.stringify(byStore.ios),JSON.stringify(byStore.android));
 const identities=new Map();
 for(const r of rows){identities.set('ios|'+r.ios_id,r.id);identities.set('android|'+r.android_id,r.id);}
 return identities;
}
function productGroupSummary(refs,identities){
 const confirmed=new Set(),unmatched=new Set();
 for(const ref of refs){
  if(identities.has(ref))confirmed.add(identities.get(ref));else unmatched.add(ref);
 }
 return {groups:confirmed.size+unmatched.size,confirmed:confirmed.size,unmatched:unmatched.size};
}
function productCounts(charts,links){
 const [apple,play]=charts.map(x=>new Set(x.rows.map(row=>row.id)));
 let both=0,one=0;
 for(const p of links){
  const members=Number(apple.has(p.ios_id))+Number(play.has(p.android_id));
  if(members===2)both++;else if(members===1)one++;
 }
 const total=apple.size+play.size;
 return {listings:total,confirmedInBoth:both,confirmedInOne:one,unmatched:total-2*both-one,groups:total-both};
}
function productSuggestions(charts,links){
 const pairedIos=new Set(links.map(l=>l.ios_id)),pairedPlay=new Set(links.map(l=>l.android_id));
 const play=new Map();
 for(const item of charts[1].rows){
  if(pairedPlay.has(item.id))continue;
  const key=productSuggestionTitle(item.name);
  if(key)play.set(key,[...(play.get(key)||[]),item]);
 }
 const suggestions=[];
 for(const ios of charts[0].rows){
  if(pairedIos.has(ios.id))continue;
  for(const android of play.get(productSuggestionTitle(ios.name))||[]){
   suggestions.push({ios,android});if(suggestions.length===30)return suggestions;
  }
 }
 return suggestions;
}
async function productBoard(db,scope,body){
 const [dates,links]=await Promise.all([productDates(db,scope),
  list(db,'SELECT '+productFields+' FROM product_links WHERE revoked_at IS NULL ORDER BY name,id')]);
 const day=nicheDay(body.day||dates[0]?.day);
 const charts=await Promise.all(STORES.map(store=>productChart(db,{...scope,store},day)));
 return {day,dates,country:scope.country,category:scope.category,collection:scope.collection,links,charts:charts.map(({store,chart})=>({store,chart})),
  counts:productCounts(charts,links),suggestions:productSuggestions(charts,links)};
}
async function productStoreReport(db,scope,id,day){
 const cutoff=localMidnight(shiftDay(day,1)),args=rivalArgs(scope,id);
 const [head,history,scan,found]=await Promise.all([
  findHead(db,scope,day),
  list(db,`SELECT id,data_day,observed_at,profile FROM rival_snapshots WHERE ${rivalKey}
   AND data_day<=? ORDER BY data_day DESC,observed_at DESC,id DESC LIMIT 12`,...args,day),
  sql(db,`SELECT id,observed_at,result_json FROM review_scans WHERE ${rivalKey}
   AND observed_at<? ORDER BY observed_at DESC,id DESC LIMIT 1`,...args,cutoff).first(),
  sql(db,`SELECT title,captured FROM found_apps WHERE ${rivalKey} AND captured<?`,...args,cutoff).first()]);
 const rank=head?await sql(db,'SELECT title,publisher,rank FROM trending_chart_entries WHERE chart_id=? AND app_id=?',head.id,id).first():null;
 const records=history.map(x=>({...x,profile:JSON.parse(x.profile)}));
 const latest=records[0],profile=latest?.profile;
 const timeline=records.length?rivalTimeline(records):null;
 const summary=scan?feedbackSummary(scan):null;
 return {store:scope.store,country:scope.country,id,url:storePage(scope,id),name:profile?.title||rank?.title||found?.title||null,
  publisher:profile?.publisher||rank?.publisher||null,rank:rank?.rank??null,
  chart:head?{id:head.id,day:head.data_day,depth:head.depth,source:head.source}:null,
  listing:latest?{id:latest.id,at:latest.observed_at,price:profile.price||null,version:profile.releases?.[0]?.version||null}:null,
  reviews:summary?{id:summary.scan,at:summary.at,sample:summary.total,low:summary.low}:null,
  updates:timeline?.updates.slice(0,5)||[]};
}
async function productCompare(db,scope,body){
 let pair,link=null;
 if(body.linkId){
  link=await sql(db,'SELECT '+productFields+' FROM product_links WHERE id=? AND revoked_at IS NULL',productLinkId(body.linkId)).first();
  if(!link)throw problem(404,'Liên kết đã gỡ hoặc không tồn tại.');
  pair={ios:link.ios_id,android:link.android_id};
 }else pair=productPairIds(body);
 const day=nicheDay(body.day),countries=[scope.country];
 if(body.secondCountry){
  const other=scopeOf({country:body.secondCountry}).country;
  if(other!==scope.country)countries.push(other);
 }
 const rows=await Promise.all(countries.flatMap(country=>STORES.map(store=>productStoreReport(db,{...scope,country,store},pair[store],day))));
 return {pair,link,day,rows};
}
async function productsApi(db,scope,path,body,reading){
 if(reading&&path==='/products')return productBoard(db,scope,body);
 if(reading&&path==='/product-compare')return productCompare(db,scope,body);
 if(!reading&&path==='/product-confirm')return productConfirm(db,scope,body);
 if(!reading&&path==='/product-revoke')return productRevoke(db,body);
 throw problem(405,'Phương thức hồ sơ sản phẩm chưa được hỗ trợ.');
}
