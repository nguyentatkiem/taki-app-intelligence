const meAssetKinds = ['ad','onboarding','paywall'];
const meMetricKinds = ['downloads','revenue'];
function meFail(message){throw problem(422,message);}
function meText(value,limit,required=false){
  if(value==null&&!required)return '';
  if(typeof value!=='string'||value.length>limit||(required&&!value.trim()))meFail('Trường văn bản bị thiếu hoặc vượt giới hạn '+limit+' ký tự.');
  return value.trim();
}
function meUrl(value){
  const text=meText(value,1800,true);
  let u;
  try{u=new URL(text);}catch{meFail('Liên kết nguồn không hợp lệ.');}
  if(u.protocol!=='https:'||u.username||u.password||[...u.searchParams.keys()].some(k=>/(token|signature|credential|api[_-]?key)/i.test(k)))meFail('Dùng liên kết HTTPS đến bằng chứng, không kèm khóa hoặc chữ ký truy cập.');
  return u.href;
}
function mePeriod(value,month=false){
  const ok=typeof value==='string'&&(month?/^\d{4}-(0[1-9]|1[0-2])$/:/^\d{4}-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/).test(value);
  if(!ok)meFail(month?'Nhập tháng dạng YYYY-MM.':'Nhập ngày dạng YYYY-MM-DD.');
  const day=month?value+'-01':value, d=new Date(day+'T00:00:00Z');
  if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==day||day>observedDay(now()))meFail('Ngày nguồn không tồn tại hoặc ở tương lai.');
  return value;
}
function meScope(row){
  if(!STORES.includes(row.store))meFail('Chọn đúng kho ứng dụng.');
  const appId=validId(row.store,row.appId);
  const country=String(row.country||'').toUpperCase();
  if(country!=='ZZ'&&!Object.hasOwn(regions,country))meFail('Chọn thị trường được hỗ trợ hoặc ZZ cho nguồn chưa ghi quốc gia.');
  return {store:row.store,appId,country};
}
function meNumber(value,integer=false){
  if(value==null||value==='')return null;
  if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>Number.MAX_SAFE_INTEGER||(integer&&!Number.isSafeInteger(value)))meFail('Giá trị phải là số hữu hạn từ 0 trở lên, lượt tải phải nguyên.');
  return value;
}
function meNormalize(row,providerName){
  if(!row||typeof row!=='object'||Array.isArray(row))meFail('Dòng dữ liệu không hợp lệ.');
  const scope=meScope(row),sourceUrl=meUrl(row.sourceUrl);
  const basis=providerName==='import'?'import':'connector';
  const provider=basis==='import'?'Nhập · '+meText(row.provider,100,true):providerName;
  const base={...scope,provider,sourceUrl,kind:row.kind};
  if(meAssetKinds.includes(row.kind)){
    const observedDay=mePeriod(row.observedDay),step=meNumber(row.step,true);
    if(step!=null&&(step<1||step>10000))meFail('Số thứ tự màn hình bắt đầu từ 1.');
    return {...base,observedDay,step,journey:meText(row.journey,160),externalId:meText(row.externalId,1800,true),
      label:meText(row.label,1000,true),mediaUrl:row.mediaUrl?meUrl(row.mediaUrl):'',
      dateBasis:basis==='connector'&&row.dateBasis==='retrieved'?'retrieved':'source'};
  }
  if(!meMetricKinds.includes(row.kind)||scope.country==='ZZ')meFail('Ước tính phải có chỉ số và quốc gia xác định.');
  const isDownload=row.kind==='downloads',period=mePeriod(row.month,true);
  const point=meNumber(row.point,isDownload),low=meNumber(row.low,isDownload),high=meNumber(row.high,isDownload);
  const currency=isDownload?'':meText(row.currency,3,true).toUpperCase();
  if((low==null)!==(high==null)||(low!=null&&(low>high||(point!=null&&(point<low||point>high)))))meFail('Cận dưới, cận trên và giá trị giữa chưa nhất quán.');
  if(!isDownload&&!/^[A-Z]{3}$/.test(currency))meFail('Mã tiền tệ cần có 3 chữ cái.');
  if(isDownload&&row.currency)meFail('Lượt tải không có tiền tệ.');
  if(point==null&&low==null&&basis==='import'&&row.unavailable!==true)meFail('Điền ước tính hoặc đánh dấu unavailable khi nguồn thiếu dữ liệu.');
  return {...base,period,currency,point,low,high,confidence:meText(row.confidence,180)||'Nguồn chưa công bố',
    method:meText(row.method,500,true)};
}
function meWrite(db,row,time){
  if(meAssetKinds.includes(row.kind))return sql(db,`INSERT INTO market_assets
    (store,app_id,country,provider,external_id,kind,observed_day,step,journey,label,source_url,media_url,date_basis,captured_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(store,app_id,country,provider,kind,external_id,observed_day)
    DO UPDATE SET step=excluded.step,journey=excluded.journey,label=excluded.label,source_url=excluded.source_url,
    media_url=excluded.media_url,date_basis=excluded.date_basis,captured_at=excluded.captured_at`,
    row.store,row.appId,row.country,row.provider,row.externalId,row.kind,row.observedDay,row.step,row.journey,row.label,row.sourceUrl,row.mediaUrl,row.dateBasis,time);
  return sql(db,`INSERT INTO market_monthly
    (store,app_id,country,provider,period,metric,currency,point,low,high,confidence,method,source_url,collected_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(store,app_id,country,provider,period,metric,currency)
    DO UPDATE SET point=excluded.point,low=excluded.low,high=excluded.high,confidence=excluded.confidence,
    method=excluded.method,source_url=excluded.source_url,collected_at=excluded.collected_at`,
    row.store,row.appId,row.country,row.provider,row.period,row.kind,row.currency,row.point,row.low,row.high,row.confidence,row.method,row.sourceUrl,time);
}
async function meSave(db,rows,provider,extra){
  if(!Array.isArray(rows)||rows.length>120)meFail('Mỗi lần nhập tối đa 120 bản ghi.');
  const time=now(), normalized=rows.map(row=>meNormalize(row,provider));
  const statements=normalized.map(row=>meWrite(db,row,time));
  if(extra)statements.push(extra);
  if(statements.length)await db.batch(statements);
  return normalized.length;
}
async function meBoard(db,env,body){
  const {store,country}=scopeOf(body), id=body.appId?validId(store,body.appId):'';
  const clause=id?' AND app_id=?':'', args=id?[id]:[];
  const [assets,monthly]=await Promise.all([
    list(db,'SELECT * FROM market_assets WHERE store=? AND country IN (?,\'ZZ\')'+clause+' ORDER BY observed_day DESC,journey,step,provider,external_id LIMIT 121',store,country,...args),
    list(db,'SELECT * FROM market_monthly WHERE store=? AND country=?'+clause+' ORDER BY period DESC,app_id,provider,metric,currency LIMIT 121',store,country,...args)
  ]);
  return {store,country,assets:assets.slice(0,120),monthly:monthly.slice(0,120),moreAssets:assets.length>120,moreMonthly:monthly.length>120,
    providers:{peekly:!!env.PEEKLY_API_KEY,asolytics:!!env.ASOLYTICS_PUBLIC_API_TOKEN}};
}
async function meFetch(url,headers){
  let response;
  try{response=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(18000)});}catch{throw problem(502,'Chưa nhận phản hồi từ nhà cung cấp. Hãy kiểm tra lịch sử tính phí trước khi đồng bộ lại.');}
  if(!response.ok)throw problem(502,'Nhà cung cấp trả HTTP '+response.status+(response.status===402?' · Đã hết hạn mức.':response.status===429?' · Tạm giới hạn tần suất.':'.'));
  if(Number(response.headers.get('content-length'))>3e6)throw problem(502,'Gói dữ liệu nhà cung cấp quá lớn.');
  const text=await response.text();
  if(text.length>3e6)throw problem(502,'Gói dữ liệu nhà cung cấp quá lớn.');
  try{return JSON.parse(text);}catch{throw problem(502,'Nhà cung cấp trả dữ liệu sai định dạng JSON.');}
}
function meAsolyticsRows(payload,scope,kind,month,sourceUrl){
  const countries=payload?.data?.countries;
  if(!Array.isArray(countries))throw problem(502,'Cấu trúc trả về của Asolytics đã thay đổi.');
  const item=countries.find(c=>c.code===scope.country);
  if(!item)return [];
  if(!Array.isArray(item.history))throw problem(502,'Asolytics thiếu danh sách lịch sử.');
  const key=kind==='downloads'?'installs':'revenue';
  return item.history.filter(x=>x.period===month).map(x=>{
    if(!Object.hasOwn(x,key))throw problem(502,'Dữ liệu tháng thiếu trường '+key+'.');
    return {...scope,kind,month,point:x[key],currency:kind==='revenue'?'USD':'',sourceUrl,method:'Asolytics · ước tính tháng từ tín hiệu cửa hàng.'};
  });
}
function mePeeklyRows(payload,scope,kind,providerId){
  const key=kind==='ad'?'ads':'paywalls', data=payload?.data??payload;
  const items=Array.isArray(data)?data:(data?.[key]??data?.items??(kind==='paywall'?data?.screens:undefined));
  if(!Array.isArray(items))throw problem(502,'Peekly trả cấu trúc chưa nhận dạng. Có thể nhập bản xuất có nguồn.');
  if(items.length>120)throw problem(502,'Nguồn vượt 120 mẫu. Dùng nhập nhiều lô từ bản xuất.');
  return items.map(item=>{
    if(!item||typeof item!=='object')throw problem(502,'Mẫu Peekly sai định dạng.');
    const id=item.id??item.ad_id??item.paywall_id??item.screen_id??item.meta_ad_id;
    const link=[item.media_url,item.image_url,item.screenshot_url,item.video_url,item.thumbnail_url,item.snapshot_url].find(v=>typeof v==='string'&&v.startsWith('https://'));
    let mediaUrl='';
    if(link){try{mediaUrl=meUrl(link);}catch{/* signed media rotates; retain provider link */}}
    if(id==null&&!mediaUrl)throw problem(502,'Mẫu Peekly thiếu mã hoặc liên kết ổn định.');
    const sourceDay=item.captured_at??item.first_seen_at??item.start_date??item.first_seen??item.date;
    const country=Object.hasOwn(regions,String(item.country_code||'').toUpperCase())?String(item.country_code).toUpperCase():'ZZ';
    const externalId=String(id??mediaUrl);
    const label=[item.title,item.headline,item.description,item.ad_text,item.body,item.screen_type].find(v=>typeof v==='string'&&v.trim())||(kind==='ad'?'Quảng cáo':'Màn hình trả phí')+' '+externalId;
    return {...scope,country,kind,observedDay:sourceDay?String(sourceDay).slice(0,10):observedDay(now()),
      dateBasis:sourceDay?'source':'retrieved',externalId,
      label:label.slice(0,1000),mediaUrl,sourceUrl:'https://peekly.app/apps/'+providerId};
  });
}
async function meSync(db,env,body){
  const {store,country}=scopeOf(body), appId=validId(store,body.appId),kind=body.kind,scope={store,country,appId};
  if(body.confirmCredits!==true)meFail('Xác nhận lần gọi có thể sử dụng hạn mức tài khoản.');
  let provider,url,headers,parse;
  if(meMetricKinds.includes(kind)){
    if(!env.ASOLYTICS_PUBLIC_API_TOKEN)throw problem(409,'Chưa cấu hình ASOLYTICS_PUBLIC_API_TOKEN trên máy chủ.');
    const month=mePeriod(body.month,true);
    url=new URL('https://app.asolytics.pro/public-api/v1/applications/'+(kind==='revenue'?'revenue':'installs'));
    for(const [k,v] of Object.entries({origin_id:appId,date_from:month,date_to:month,'country_codes[]':country}))url.searchParams.set(k,v);
    provider='Asolytics';headers={'X-PUBLIC-API-TOKEN':env.ASOLYTICS_PUBLIC_API_TOKEN};parse=payload=>meAsolyticsRows(payload,scope,kind,month,url.href);
  }else if(kind==='ad'||kind==='paywall'){
    if(!env.PEEKLY_API_KEY)throw problem(409,'Chưa cấu hình PEEKLY_API_KEY trên máy chủ.');
    const id=meText(body.providerId,128,true);
    if(!/^[\w-]+$/.test(id))meFail('Nhập mã hồ sơ do Peekly cấp.');
    url=new URL('https://peekly.app/api/v1/apps/'+id+'/'+(kind==='ad'?'ads':'paywalls'));
    if(kind==='ad')url.searchParams.set('limit','8');
    provider='Peekly';headers={Authorization:'Bearer '+env.PEEKLY_API_KEY};parse=payload=>mePeeklyRows(payload,scope,kind,id);
  }else meFail('Chọn nguồn quảng cáo, paywall hoặc ước tính theo tháng.');
  const started=now(),owner=crypto.randomUUID(),requestKey=await hash(JSON.stringify([url.href,store,appId,observedDay(started)]));
  // One provider call per request per day, including across concurrent client retries.
  await sql(db,'INSERT INTO market_provider_receipts(request_key,started_at,owner) VALUES(?,?,?) ON CONFLICT DO NOTHING',requestKey,started,owner).run();
  const receipt=await sql(db,'SELECT owner,outcome FROM market_provider_receipts WHERE request_key=?',requestKey).first();
  if(receipt.owner!==owner){
    if(receipt.outcome&&receipt.outcome!=='error')return {...JSON.parse(receipt.outcome),cached:true};
    throw problem(409,receipt.outcome==='error'?'Lượt này đã lỗi. Kiểm tra hạn mức nguồn, dùng tệp xuất hoặc thử vào ngày sau.':'Yêu cầu cùng loại đang được xử lý hoặc chờ xác minh, tránh trừ phí lần hai.');
  }
  try{
    const rows=parse(await meFetch(url,headers)),result={provider,saved:rows.length};
    const done=sql(db,'UPDATE market_provider_receipts SET completed_at=?,outcome=? WHERE request_key=? AND owner=?',now(),JSON.stringify(result),requestKey,owner);
    await meSave(db,rows,provider,done);
    return result;
  }catch(err){
    await sql(db,'UPDATE market_provider_receipts SET completed_at=?,outcome=? WHERE request_key=? AND owner=?',now(),'error',requestKey,owner).run();
    throw err;
  }
}
async function meRoute(db,env,path,reading,body){
  if(path==='/competitive-board'&&reading)return meBoard(db,env,body);
  if(path==='/competitive-import'&&!reading){
    if(!Array.isArray(body.rows)||!body.rows.length)meFail('Cần ít nhất một bản ghi.');
    return {saved:await meSave(db,body.rows,'import')};
  }
  if(path==='/competitive-sync'&&!reading)return meSync(db,env,body);
  throw problem(405,'Tác vụ hoặc phương thức không hợp lệ.');
}
