// Normalize only store-published listing metadata. The source is data, never executable script.
function storePage(scope,id){
 const market=scope.country.toLowerCase();
 if(scope.store==='ios')return 'https://apps.apple.com/'+market+'/app/id'+id;
 return 'https://play.google.com/store/apps/details?'+new URLSearchParams({id,hl:COUNTRIES[scope.country],gl:market});
}
function listingText(value,limit=250){
 if(typeof value!=='string')return '';
 return value.replace(/<[^>]*>/g,' ').replace(/&(?:amp|lt|gt|quot|#39|nbsp);/g,t=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'",'&nbsp;':' '})[t]).replace(/\s+/g,' ').trim().slice(0,limit);
}
function listingStamp(value){
 const time=typeof value==='number'?value*1000:Date.parse(value);
 return Number.isFinite(time)&&time>=Date.UTC(2007,0)&&time<=Date.now()+86400000?new Date(time).toISOString():null;
}
function readJsonLd(html){
 for(const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  try{const obj=JSON.parse(m[1]);if(obj['@type']==='SoftwareApplication')return obj;}catch{}
 }
 return {};
}
function listingAsset(url,width,height){
 const safe=officialIcon(url);
 if(!safe||safe.length>1700)return null;
 const good=n=>Number.isInteger(n)&&n>0&&n<50000?n:null;
 return {url:safe,width:good(width),height:good(height)};
}
function priceFromLd(ld){
 const offer=Array.isArray(ld.offers)?ld.offers[0]:ld.offers;
 if(!offer||offer.price==null||!/^\d+(\.\d+)?$/.test(String(offer.price)))return null;
 const value=Number(offer.price);
 if(value===0)return 'Miễn phí';
 if(!Number.isFinite(value)||!/^[A-Z]{3}$/.test(offer.priceCurrency))return null;
 return value.toLocaleString('vi-VN')+' '+offer.priceCurrency;
}
function parseAppleListing(html,scope,id){
 const value=html.match(/<script[^>]*\bid=["']serialized-server-data["'][^>]*>([\s\S]*?)<\/script>/i);
 const root=value&&JSON.parse(value[1])?.data?.find(x=>String(x.intent?.id)===id&&x.intent?.storefront?.toUpperCase()===scope.country);
 const data=root?.data,sh=data?.shelfMapping,lock=data?.lockup;
 if(!sh||!lock||String(lock.adamId)!==id)throw problem(502,'Trang App Store không khớp mã hoặc quốc gia.');
 const ld=readJsonLd(html);
 const releaseList=sh.mostRecentVersion?.seeAllAction?.pageData?.shelves?.flatMap(x=>x.items||[])||[];
 const releases=(releaseList.length?releaseList:sh.mostRecentVersion?.items||[]).map(r=>({
  version:listingText(r.primarySubtitle,60).replace(/^.*?(?=\d)/,''),
  updated:listingStamp(r.secondarySubtitle),notes:listingText(r.text,450)
 })).filter(r=>/^\d[\w. -]*$/.test(r.version)&&r.updated);
 const phone=sh.product_media_phone_?.items?.filter(x=>x.screenshot)||[];
 const media=phone.length?phone:sh.product_media_pad_?.items||[];
 const assets=media.map(x=>x.screenshot).filter(x=>x?.template).map(a=>{
   const url=a.template.replaceAll('{w}','600').replaceAll('{h}','1300').replaceAll('{c}','bb').replaceAll('{f}','jpg');
   return url.includes('{')?null:listingAsset(url,a.width,a.height);
 });
 const offer=lock.offerDisplayProperties||data.titleOfferDisplayProperties;
 return {title:lock.title||data.title,publisher:ld.author?.name,subtitle:lock.subtitle,price:priceFromLd(ld),iap:offer?.hasInAppPurchases===true?'Kho ghi nhận mua trong ứng dụng':null,
   ads:null,description:sh.description?.items?.[0]?.paragraph?.text||ld.description,assets,layout:phone.length?'iPhone':'iPad',
   rating:ld.aggregateRating?.ratingValue,ratings:ld.aggregateRating?.reviewCount??ld.aggregateRating?.ratingCount,
   releases,source:'App Store',sourceUrl:storePage(scope,id)};
}
function parseAppleLookup(raw,scope,id){
 const app=raw?.results?.find(x=>String(x.trackId)===id);
 const url=app?.trackViewUrl||'';
 if(!app||!url.startsWith('https://apps.apple.com/'+scope.country.toLowerCase()+'/')||!url.includes('/id'+id))throw problem(502,'Hồ sơ Apple không khớp thị trường và mã app.');
 const phone=app.screenshotUrls||[],assets=(phone.length?phone:app.ipadScreenshotUrls||[]).map(x=>listingAsset(x));
 return {title:app.trackName,publisher:app.artistName,price:app.price===0?'Miễn phí':app.formattedPrice,
   assets,layout:phone.length?'iPhone':'iPad',rating:app.averageUserRating,ratings:app.userRatingCount,description:app.description,
   releases:[{version:app.version,updated:listingStamp(app.currentVersionReleaseDate),notes:app.releaseNotes}],
   source:'Apple Lookup',sourceUrl:storePage(scope,id)};
}
function parsePlayListing(html,scope,id){
 const ld=readJsonLd(html);
 for(const chunk of html.match(/>AF_initDataCallback[\s\S]*?<\/script/g)||[]){
  if(!/key:\s*'ds:5'/.test(chunk))continue;
  const match=chunk.match(/data:([\s\S]*?),\s*sideChannel:\s*\{\}\}\);<\//);
  if(!match)continue;
  const a=JSON.parse(match[1])?.[1]?.[2];
  if(a?.[77]?.[0]!==id||!a?.[0]?.[0])throw problem(502,'Google Play không xác nhận đúng mã gói.');
  const assets=(a[78]?.[0]||[]).map(p=>listingAsset(p?.[3]?.[2],p?.[2]?.[1],p?.[2]?.[0]));
  return {title:a[0][0],publisher:a[68]?.[0]||ld.author?.name,subtitle:a[73]?.[0]?.[1],price:priceFromLd(ld),
   ads:listingText(a[48]?.[0])||null,iap:listingText(a[19]?.[0])||null,description:a[72]?.[0]?.[1]||ld.description,
   assets,layout:'Android',rating:ld.aggregateRating?.ratingValue,ratings:ld.aggregateRating?.ratingCount??ld.aggregateRating?.reviewCount,
   releases:[{version:a[140]?.[0]?.[0]?.[0],updated:listingStamp(a[145]?.[0]?.[1]?.[0]),notes:a[144]?.[1]?.[1]}],
   source:'Google Play',sourceUrl:storePage(scope,id)};
 }
 throw problem(502,'Google Play chưa trả hồ sơ có thể đọc.');
}
function sanitizeListing(raw,scope,id){
 const title=listingText(raw.title,240),description=listingText(raw.description,16000);
 if(!title)throw problem(502,'Thiếu tên app từ cửa hàng.');
 const seen=new Set(),assets=[];
 for(const item of raw.assets||[]){
  if(!item?.url||seen.has(item.url))continue;
  const shot=listingAsset(item.url,item.width,item.height);
  if(shot){assets.push(shot);seen.add(shot.url);}
  if(assets.length===12)break;
 }
 const versions=new Set(),releases=[];
 for(const row of raw.releases||[]){
  const version=listingText(row.version,60),updated=listingStamp(row.updated);
  if(!version||versions.has(version))continue;
  versions.add(version);releases.push({version,updated,notes:listingText(row.notes,450)});
  if(releases.length===30)break;
 }
 releases.sort((a,b)=>(b.updated||'').localeCompare(a.updated||''));
 const rating=Number(raw.rating),ratings=Number(raw.ratings);
 const subscription=/\b(subscription|subscribe|recurring billing|auto renewable|auto renew|gia han tu dong|goi dang ky|dang ky dinh ky)\b/i.test(simplify(description));
 return {id,store:scope.store,country:scope.country,title,publisher:listingText(raw.publisher),subtitle:listingText(raw.subtitle),
   price:listingText(raw.price,100)||null,iap:listingText(raw.iap,140)||null,ads:listingText(raw.ads,100)||null,
   subscriptionMention:subscription,layout:listingText(raw.layout,40),assets,releases,
   rating:rating>0&&rating<=5?Math.round(rating*100)/100:null,ratings:raw.ratings!=null&&Number.isSafeInteger(ratings)&&ratings>=0?ratings:null,
   source:listingText(raw.source,80),sourceUrl:storePage(scope,id)};
}
async function loadPublicListing(scope,id){
 const url=storePage(scope,id);
 try{
  const html=await fetchSource(url);
  return sanitizeListing(scope.store==='ios'?parseAppleListing(html,scope,id):parsePlayListing(html,scope,id),scope,id);
 }catch(e){
  if(e.sourceStatus===429)throw e;
  if(scope.store==='ios'){
   try{
    const query=new URLSearchParams({id,country:scope.country.toLowerCase()});
    const obj=JSON.parse(await fetchSource('https://itunes.apple.com/lookup?'+query));
    return sanitizeListing(parseAppleLookup(obj,scope,id),scope,id);
   }catch(lookupError){if(lookupError.sourceStatus===429)throw lookupError;}
  }
  throw e.status?e:problem(502,'Cấu trúc hồ sơ cửa hàng đã thay đổi hoặc tạm thời không đọc được.');
 }
}

