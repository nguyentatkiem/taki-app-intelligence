// Storefront portfolios and the recommendation shelves on individual app pages.
const studioChannelNames=['telegram','slack','discord'];
function studioChannels(env){
 const ready={telegram:/^\d+:[\w-]+$/.test(env.TAKI_TELEGRAM_TOKEN||'')&&/^(?:-?\d+|@[\w]{5,})$/.test(env.TAKI_TELEGRAM_CHAT_ID||'')};
 for(const name of ['slack','discord']){
  const raw=env['TAKI_'+name.toUpperCase()+'_WEBHOOK'];
  try{
   const url=new URL(raw);
   ready[name]=url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&!url.search&&!url.hash&&
    (name==='slack'?url.hostname==='hooks.slack.com'&&/^\/services\/[\w-]+\/[\w-]+\/[\w-]+$/.test(url.pathname):
     url.hostname==='discord.com'&&/^\/api\/webhooks\/\d+\/[\w.-]+$/.test(url.pathname));
  }catch{ready[name]=false;}
 }
 return ready;
}
function studioAppleData(html,scope,id,type){
 const m=html.match(/<script[^>]*\bid=["']serialized-server-data["'][^>]*>([\s\S]*?)<\/script>/i);
 const page=m&&JSON.parse(m[1])?.data?.find(x=>x.intent?.$kind===type&&String(x.intent.id)===String(id)&&x.intent.storefront?.toUpperCase()===scope.country);
 if(!page?.data)throw problem(502,'Trang Apple không khớp mã hoặc thị trường yêu cầu.');
 return page.data;
}
function studioGoogleData(html){
 const out={};
 for(const part of html.match(/>AF_initDataCallback[\s\S]*?<\/script/g)||[]){
  const key=part.match(/key:\s*'(ds:\d+)'/)?.[1],raw=part.match(/data:([\s\S]*?),\s*sideChannel:\s*\{\}\}\);<\//)?.[1];
  if(key&&raw)out[key]=JSON.parse(raw);
 }
 return out;
}
function studioRows(store,inputs,exclude=''){
 const seen=new Map();
 for(const x of inputs){
  const id=String(x.id||''),title=listingText(x.title,300);
  if(!title||!(store==='ios'?/^\d{4,16}$/:/^[\w]+(?:\.[\w]+)+$/).test(id)||id.length>200||id===exclude||seen.has(id))continue;
  seen.set(id,{id,title,released:listingStamp(x.released)?.slice(0,10)||null});if(seen.size===200)break;
 }
 return [...seen.values()];
}
function studioPlayRows(rows,wrapped=false){
 return (rows||[]).map(r=>{const a=wrapped?r?.[0]:r;return {id:a?.[0]?.[0],title:a?.[3]};});
}
function studioPlayId(raw){
 const id=String(raw||'').trim();
 if(!id||id.length>220||/[\u0000-\u001f\u007f]/.test(id))throw problem(422,'Mã nhà phát hành Google Play không hợp lệ.');
 return id;
}
function studioPlayPublisherUrl(scope,publisherId){
 const path=/^\d+$/.test(publisherId)?'dev':'developer';
 return 'https://play.google.com/store/apps/'+path+'?'+new URLSearchParams({id:publisherId,gl:scope.country.toLowerCase(),hl:COUNTRIES[scope.country]});
}
function studioGoogleProfile(html,scope,id){
 const chunks=studioGoogleData(html),app=chunks['ds:5']?.[1]?.[2];
 if(app?.[77]?.[0]!==id)throw problem(502,'Google Play chưa xác nhận mã ứng dụng.');
 const href=new URL(app?.[68]?.[1]?.[4]?.[2]||'','https://play.google.com');
 if(href.origin!=='https://play.google.com'||!['/store/apps/dev','/store/apps/developer'].includes(href.pathname))
  throw problem(502,'Không nhận diện được liên kết nhà phát hành.');
 const publisherId=studioPlayId(href.searchParams.get('id'));
 const shelves=Object.values(chunks).flatMap(c=>Array.isArray(c?.[1]?.[1])?c[1][1]:[]);
 const similar=shelves.find(c=>/^similar_(?:apps|games)(?:_|$)/i.test(c?.[3]?.[1]?.[0]?.[0]||''));
 return {publisherId,name:listingText(app[68][0]),title:listingText(app[0][0]),similar:studioRows('android',studioPlayRows(similar?.[21]?.[0]),id),
  similarAvailable:Array.isArray(similar?.[21]?.[0]),sourceUrl:storePage(scope,id)};
}
async function studioProfile(scope,id){
 const html=await fetchSource(storePage(scope,id));
 if(scope.store==='android')return studioGoogleProfile(html,scope,id);
 const app=studioAppleData(html,scope,id,'ProductPageIntent'),action=app.developerAction;
 const url=String(action?.pageUrl||action?.actionMetrics?.data?.[0]?.fields?.actionUrl||'');
 const publisherId=url.match(/\/developer\/(?:[^/?]+\/)?id(\d{4,16})(?:[/?#]|$)/)?.[1];
 if(!publisherId)throw problem(502,'Trang Apple chưa cung cấp mã nhà phát hành.');
 const rows=app.shelfMapping?.similarItems?.items;
 return {publisherId,name:listingText(action.title),title:listingText(app.title),similar:studioRows('ios',(rows||[]).map(x=>({id:x.adamId,title:x.title})),id),
  similarAvailable:Array.isArray(rows),sourceUrl:storePage(scope,id)};
}
function studioPlayCatalog(html,scope,id){
 const data=studioGoogleData(html),sections=data['ds:3']?.[0]?.[1];
 // The first section is the developer's catalog. Later sections can contain recommendations.
 const first=sections?.[0],numeric=/^\d+$/.test(id);
 const normalize=v=>String(v||'').trim().normalize('NFKC').toLowerCase();
 const cards=numeric?first?.[21]?.[0]:first?.[22]?.[0]?.filter(r=>normalize(r?.[0]?.[14])===normalize(id));
 const rows=studioPlayRows(cards,!numeric);
 return {rows:studioRows('android',rows),coverage:'Trang danh mục công khai đầu tiên của Google Play',sourceUrl:studioPlayPublisherUrl(scope,id)};
}
async function studioCatalog(scope,id){
 const cc=scope.country.toLowerCase();
 if(scope.store==='android')return studioPlayCatalog(await fetchSource(studioPlayPublisherUrl(scope,id)),scope,id);
 const query='https://itunes.apple.com/lookup?'+new URLSearchParams({id,country:cc,entity:'software',limit:'200'});
 try{
  const r=JSON.parse(await fetchSource(query));
  const items=r?.results?.filter(x=>String(x.artistId)===id&&x.wrapperType==='software'&&x.trackViewUrl?.startsWith('https://apps.apple.com/'+cc+'/'));
  if(!items?.length)throw problem(502,'Apple Lookup chưa trả danh mục đã xác thực.');
  return {rows:studioRows('ios',items.map(a=>({id:a.trackId,title:a.trackName,released:a.releaseDate}))),coverage:'Apple Lookup · tối đa 200 ứng dụng',sourceUrl:query};
 }catch(err){
  if(/HTTP (403|429)/.test(err.message))throw err;
  const url='https://apps.apple.com/'+cc+'/developer/id'+id;
  const page=studioAppleData(await fetchSource(url),scope,id,'DeveloperPageIntent');
  const inputs=(page.shelves||[]).flatMap(s=>(s.items||[]).filter(x=>x.$kind==='Lockup'&&x.bundleId).map(x=>({id:x.adamId,title:x.title})));
  return {rows:studioRows('ios',inputs),coverage:'Các mục ứng dụng hiển thị trên trang nhà phát hành App Store',sourceUrl:url};
 }
}
function studioFollowId(body){
 if(!/^[a-f0-9]{64}$/.test(body.followId||''))throw problem(422,'Mã theo dõi không hợp lệ.');
 return body.followId;
}
async function studioFollow(db,env,scope,body){
 const ready=studioChannels(env),channels=body.channels??[];
 if(!Array.isArray(channels)||channels.some(c=>!studioChannelNames.includes(c)||!ready[c]))
  throw problem(422,'Kênh gửi chưa được cấu hình trên máy chủ.');
 const {store,country}=scope;
 if(body.followId){
  const id=studioFollowId(body),old=await sql(db,'SELECT id FROM studio_follows WHERE id=? AND store=? AND country=?',id,store,country).first();
  if(!old)throw problem(404,'Không tìm thấy nhà phát hành.');
  const enabled=body.enabled!==false;
  await db.batch([
   sql(db,`UPDATE studio_follows SET enabled=?,channels=?,baseline_at=CASE WHEN enabled=0 AND ?=1 THEN NULL ELSE baseline_at END,
      last_attempt=CASE WHEN enabled=0 AND ?=1 THEN NULL ELSE last_attempt END,lease=NULL,lease_until=NULL WHERE id=?`,
      Number(enabled),JSON.stringify(enabled?channels:[]),Number(enabled),Number(enabled),id),
   sql(db,"UPDATE studio_deliveries SET status='cancelled' WHERE follow_id=? AND status IN ('pending','retry') AND channel NOT IN (SELECT value FROM json_each(?))",id,JSON.stringify(enabled?channels:[]))
  ]);
  return {id,enabled};
 }
 const profile=await studioProfile(scope,validId(store,body.appId));
 const id=await hash(JSON.stringify([store,country,profile.publisherId]));
 await sql(db,`INSERT INTO studio_follows(id,store,country,publisher_id,publisher_name,channels) VALUES(?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET enabled=1,baseline_at=CASE WHEN enabled=0 THEN NULL ELSE baseline_at END,
    last_attempt=CASE WHEN enabled=0 THEN NULL ELSE last_attempt END,publisher_name=excluded.publisher_name`,
    id,store,country,profile.publisherId,profile.name||profile.publisherId,JSON.stringify(channels)).run();
 return {id,enabled:true,name:profile.name};
}
async function studioCapture(db,scope,body){
 const id=studioFollowId(body),stamp=now(),lease=crypto.randomUUID(),until=new Date(Date.now()+180000).toISOString();
 const follow=await sql(db,`UPDATE studio_follows SET lease=?,lease_until=?,last_attempt=?,failure=NULL
   WHERE id=? AND store=? AND country=? AND enabled=1 AND (lease IS NULL OR lease_until<?) RETURNING *`,
   lease,until,stamp,id,scope.store,scope.country,stamp).first();
 if(!follow)throw problem(409,'Nhà phát hành đã tắt theo dõi hoặc đang được quét.');
 try{
  const snapshot=await studioCatalog(scope,follow.publisher_id);
  if(!snapshot.rows.length)throw problem(502,'Cửa hàng chưa trả mục danh mục có thể xác nhận.');
  const params=JSON.stringify(snapshot.rows),sourceDay=observedDay(stamp);
  const guard='EXISTS (SELECT 1 FROM studio_follows f WHERE f.id=? AND f.lease=? AND f.enabled=1)';
  // A single transaction ties discovered rows and all queued deliveries to the verified snapshot.
  const ops=[];
  if(follow.baseline_at){
   ops.push(sql(db,`INSERT OR IGNORE INTO studio_events(follow_id,app_id,detected_at,kind)
    SELECT ?,r.value->>'$.id',?,CASE WHEN r.value->>'$.released' BETWEEN ? AND ? THEN 'released' ELSE 'discovered' END FROM json_each(?) r
    WHERE ${guard} AND NOT EXISTS (SELECT 1 FROM studio_apps a WHERE a.follow_id=? AND a.app_id=r.value->>'$.id')`,
    id,stamp,observedDay(follow.last_seen||follow.baseline_at),sourceDay,params,id,lease,id));
   ops.push(sql(db,`INSERT OR IGNORE INTO studio_deliveries(follow_id,app_id,channel)
      SELECT e.follow_id,e.app_id,c.value FROM studio_events e JOIN studio_follows f ON f.id=e.follow_id, json_each(f.channels) c
      WHERE e.follow_id=? AND e.detected_at=? AND f.lease=? AND f.enabled=1`,id,stamp,lease));
  }
  ops.push(sql(db,`INSERT INTO studio_apps(follow_id,app_id,title,released,first_seen,last_seen)
    SELECT ?,r.value->>'$.id',r.value->>'$.title',r.value->>'$.released',?,? FROM json_each(?) r WHERE ${guard}
    ON CONFLICT(follow_id,app_id) DO UPDATE SET title=excluded.title,released=COALESCE(excluded.released,studio_apps.released),last_seen=excluded.last_seen`,
    id,stamp,stamp,params,id,lease));
  ops.push(sql(db,'UPDATE studio_follows SET baseline_at=COALESCE(baseline_at,?),last_seen=?,coverage=?,source_url=?,lease=NULL,lease_until=NULL WHERE id=? AND lease=?',stamp,stamp,snapshot.coverage,snapshot.sourceUrl,id,lease));
  await db.batch(ops);
  const saved=await sql(db,'SELECT last_seen FROM studio_follows WHERE id=?',id).first();
  if(saved?.last_seen!==stamp)throw problem(409,'Trạng thái theo dõi đã thay đổi trong lúc lấy nguồn.');
  return {id,baseline:!follow.baseline_at,count:snapshot.rows.length,observed:stamp};
 }catch(err){
  const message=err.status?err.message:'Nguồn trả về định dạng chưa hỗ trợ.';
  await sql(db,'UPDATE studio_follows SET failure=?,lease=NULL,lease_until=NULL WHERE id=? AND lease=?',message,id,lease).run();
  throw problem(err.status||502,message);
 }
}
async function studioSend(db,env){
 const stamp=now(),ready=studioChannels(env);
 await sql(db,"UPDATE studio_deliveries SET status='uncertain',detail='Hết thời gian chờ xác nhận từ kênh.' WHERE status='sending' AND updated<?",new Date(Date.now()-180000).toISOString()).run();
 const rows=await list(db,`SELECT d.follow_id,d.app_id,d.channel,f.publisher_name,f.store,f.country,a.title,e.kind
 FROM studio_deliveries d JOIN studio_follows f ON f.id=d.follow_id JOIN studio_apps a ON a.follow_id=d.follow_id AND a.app_id=d.app_id
 JOIN studio_events e ON e.follow_id=d.follow_id AND e.app_id=d.app_id
 WHERE (d.status='pending' OR (d.status='retry' AND d.updated<=?)) AND f.enabled=1
 AND EXISTS(SELECT 1 FROM json_each(f.channels) WHERE value=d.channel)
 ORDER BY e.detected_at,d.channel,d.app_id LIMIT 10`,stamp);
 const sent={sent:0,blocked:0,failed:0,retry:0,uncertain:0};
 for(const r of rows){
  const key=[r.follow_id,r.app_id,r.channel],attempt=crypto.randomUUID();
  if(!ready[r.channel]){sent.blocked++;continue;}
  const claimed=await sql(db,`UPDATE studio_deliveries SET status='sending',updated=?,attempt=?
   WHERE follow_id=? AND app_id=? AND channel=? AND (status='pending' OR (status='retry' AND updated<=?))
   AND EXISTS(SELECT 1 FROM studio_follows f,json_each(f.channels) c WHERE f.id=studio_deliveries.follow_id AND f.enabled=1 AND c.value=studio_deliveries.channel) RETURNING attempt`,now(),attempt,...key,stamp).first();
  if(!claimed)continue;
  const source=storePage(r,r.app_id),summary=(r.kind==='released'?'Ngày phát hành mới được xác nhận':'Mới thấy trong danh mục')+' · '+r.publisher_name+' · '+r.country+'\n'+r.title+'\n'+source;
  let url,payload;
  if(r.channel==='telegram'){
   url='https://api.telegram.org/bot'+env.TAKI_TELEGRAM_TOKEN+'/sendMessage';
   payload={chat_id:env.TAKI_TELEGRAM_CHAT_ID,text:summary,link_preview_options:{is_disabled:true}};
  }else if(r.channel==='slack'){
   url=env.TAKI_SLACK_WEBHOOK;
   payload={text:summary.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),mrkdwn:false,unfurl_links:false,unfurl_media:false};
  }else{url=env.TAKI_DISCORD_WEBHOOK;payload={content:summary,allowed_mentions:{parse:[]}};}
  let status='uncertain',detail='Chưa nhận xác nhận gửi. Kiểm tra trực tiếp trên kênh.',updated=now();
  try{
   const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',
    signal:AbortSignal.timeout(5000),body:JSON.stringify(payload)});
   if(response.ok){
    let ok=true;
    if(r.channel==='telegram')ok=(await response.json())?.ok===true;
    if(ok){status='sent';detail=null;}
   }else if(response.status===429){
    let wait=Number(response.headers.get('Retry-After'));
    if(r.channel==='telegram'){try{wait=Number((await response.json())?.parameters?.retry_after)||wait;}catch{}}
    if(!Number.isFinite(wait)||wait<=0)wait=3600;
    status='retry';updated=new Date(Date.now()+Math.min(wait,604800)*1000).toISOString();detail='Kênh giới hạn tần suất.';
   }else if(response.status>=400&&response.status<500){
    status='failed';detail='Kênh từ chối · HTTP '+response.status;
   }
  }catch{}
  await sql(db,'UPDATE studio_deliveries SET status=?,updated=?,detail=? WHERE follow_id=? AND app_id=? AND channel=? AND attempt=?',
   status,updated,detail,...key,attempt).run();
  sent[status]++;
 }
 return sent;
}
async function studioBoard(db,env,scope){
 const fields=[scope.store,scope.country];
 const follows=await list(db,`SELECT f.id,f.publisher_name,f.publisher_id,f.enabled,f.channels,f.baseline_at,f.last_seen,f.last_attempt,f.failure,f.coverage,f.source_url,
    (SELECT COUNT(*) FROM studio_apps a WHERE a.follow_id=f.id AND a.last_seen=f.last_seen) AS total
    FROM studio_follows f WHERE f.store=? AND f.country=? ORDER BY f.enabled DESC,f.publisher_name`,...fields);
 const events=await list(db,`SELECT e.follow_id,e.app_id,e.kind,e.detected_at,a.title,a.released,f.publisher_name,
   (SELECT json_group_object(channel,status) FROM studio_deliveries d WHERE d.follow_id=e.follow_id AND d.app_id=e.app_id) AS delivery
   FROM studio_events e JOIN studio_apps a ON a.app_id=e.app_id AND a.follow_id=e.follow_id JOIN studio_follows f ON f.id=e.follow_id
   WHERE f.store=? AND f.country=? ORDER BY e.detected_at DESC,e.app_id LIMIT 80`,...fields);
 return {store:scope.store,country:scope.country,channels:studioChannels(env),follows:follows.map(f=>({...f,channels:JSON.parse(f.channels)})),
    events:events.map(e=>({...e,url:storePage(scope,e.app_id),delivery:JSON.parse(e.delivery)}))};
}
async function studioApi(db,env,scope,path,body,reading){
 if(reading&&path==='/studio')return studioBoard(db,env,scope);
 if(reading&&path==='/studio-plan'){
  const today=observedDay(now()),start=new Date(Date.parse(today+'T00:00:00+07:00')).toISOString();
  return {day:today,items:await list(db,`SELECT id AS followId,store,country FROM studio_follows WHERE enabled=1
   AND (last_attempt IS NULL OR last_attempt<?) ORDER BY COALESCE(last_attempt,''),id`,start)};
 }
 if(reading&&path==='/studio-portfolio'){
  const id=studioFollowId(body);
  const f=await sql(db,'SELECT last_seen,publisher_name,coverage,source_url FROM studio_follows WHERE id=? AND store=? AND country=?',id,scope.store,scope.country).first();
  if(!f)throw problem(404,'Không tìm thấy nhà phát hành.');
  const rows=await list(db,'SELECT app_id,title,released,first_seen FROM studio_apps WHERE follow_id=? AND last_seen=? ORDER BY title',id,f.last_seen);
  return {...f,rows:rows.map(a=>({...a,url:storePage(scope,a.app_id)}))};
 }
 if(!reading&&path==='/studio-profile')return studioProfile(scope,validId(scope.store,body.appId));
 if(!reading&&path==='/studio-follow')return studioFollow(db,env,scope,body);
 if(!reading&&path==='/studio-refresh')return studioCapture(db,scope,body);
 if(!reading&&path==='/studio-send')return studioSend(db,env);
 throw problem(405,'Phương thức theo dõi nhà phát hành không hợp lệ.');
}
