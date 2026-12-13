// Saved ASO campaigns share the public store observations with the existing keyword scanner.
const asoTerm = value => String(value??'').normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();
function asoStrings(values,limit,convert,label,emptyAllowed=false){
 if(!Array.isArray(values)||values.length>limit||(!emptyAllowed&&!values.length)||values.some(x=>typeof x!=='string'||!x.trim()))throw problem(422,'Kiểm tra '+label+' (tối đa '+limit+').');
 return [...new Set(values.map(convert))];
}
function asoDecode(row){
 return {id:row.id,name:row.name,store:row.store,appId:row.app_id,peers:JSON.parse(row.peers),markets:JSON.parse(row.markets),terms:JSON.parse(row.terms),active:!!row.active,revision:row.revision};
}
async function asoSave(db,scope,b){
 const name=required(b.name,100,'tên nhóm'),appId=validId(scope.store,b.appId);
 const terms=asoStrings(b.terms,40,v=>required(asoTerm(v),120,'từ khóa'),'từ khóa');
 const markets=asoStrings(b.markets,8,v=>scopeOf({store:scope.store,country:v.trim()}).country,'thị trường');
 const peers=asoStrings(b.peers??[],8,v=>validId(scope.store,v.trim()),'đối thủ',true);
 if(peers.includes(appId)||typeof b.active!=='boolean')throw problem(422,'Kiểm tra trạng thái và mã app đối thủ.');
 const fields=[name,scope.store,appId,...[peers,markets,terms].map(v=>JSON.stringify(v)),Number(b.active)];
 if(b.campaignId){
  const updated=await sql(db,'UPDATE aso_campaigns SET name=?,store=?,app_id=?,peers=?,markets=?,terms=?,active=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?',...fields,now(),b.campaignId,Number(b.revision)||0).run();
  if(!updated.meta.changes)throw problem(409,'Cấu hình đã đổi. Tải lại trước khi lưu.');
  return {id:b.campaignId};
 }
 const id=await hash(JSON.stringify(['aso',scope.store,appId,asoTerm(name)]));
 await sql(db,'INSERT OR IGNORE INTO aso_campaigns(id,name,store,app_id,peers,markets,terms,active,revision,updated_at) VALUES(?,?,?,?,?,?,?,?,1,?)',id,...fields,now()).run();
 const stored=asoDecode(await sql(db,'SELECT * FROM aso_campaigns WHERE id=?',id).first());
 if(stored.name!==name||stored.active!==b.active||[terms,markets,peers].some((v,i)=>JSON.stringify(v)!==JSON.stringify([stored.terms,stored.markets,stored.peers][i])))throw problem(409,'Tên nhóm đã tồn tại cho app này. Hãy mở nhóm để chỉnh sửa.');
 return {id};
}
async function asoPlan(db,day,campaignId=null){
 const campaigns=(await list(db,'SELECT * FROM aso_campaigns WHERE active=1'+(campaignId?' AND id=?':'')+' ORDER BY id',...(campaignId?[campaignId]:[]))).map(asoDecode);
 const [scans,profiles,titles]=await Promise.all([
  list(db,'SELECT DISTINCT store,country,term_key FROM keyword_scans WHERE observed_at>=? AND observed_at<?',localMidnight(day),localMidnight(shiftDay(day,1))),
  list(db,'SELECT DISTINCT store,country,app_id FROM rival_snapshots WHERE data_day=?',day),
  list(db,`SELECT c.id AS campaignId,m.value AS country,p.value AS id,(SELECT json_extract(profile,'$.title')
   FROM rival_snapshots r WHERE r.store=c.store AND r.country=m.value AND r.app_id=p.value AND r.data_day<?
   ORDER BY r.data_day DESC,r.observed_at DESC,r.id DESC LIMIT 1) AS title FROM aso_campaigns c
   JOIN json_each(c.markets) m JOIN json_each(c.peers) p WHERE c.active=1`+(campaignId?' AND c.id=?':''),day,...(campaignId?[campaignId]:[]))]);
 const titleGroups=new Map();
 for(const row of titles){
  if(!row.title)continue;
  const k=row.campaignId+'/'+row.country;
  if(!titleGroups.has(k))titleGroups.set(k,[]);
  titleGroups.get(k).push(row);
 }
 const seenScans=new Set(scans.map(v=>JSON.stringify([v.store,v.country,v.term_key]))),seenProfiles=new Set(profiles.map(v=>JSON.stringify([v.store,v.country,v.app_id])));
 const jobs=[],research=[];
 for(const c of campaigns)for(const country of c.markets){
  const add=(kind,key,value,seen)=>{
   const k=JSON.stringify([c.store,country,value]);
   if(seen.has(k))return;
   seen.add(k); jobs.push({kind,store:c.store,country,[key]:value});
  };
  for(const term of c.terms)add('scan','term',term,seenScans);
  for(const id of [c.appId,...c.peers])add('listing','appId',id,seenProfiles);
  if(c.peers.length)research.push([c,country]);
 }
 // Select from titles observed before today so today's profile collection cannot shift planned terms.
 for(const [c,country] of research){
  for(const term of asoRotateTerms(titleGroups.get(c.id+'/'+country)||[],c.terms,day)){
   const key=JSON.stringify([c.store,country,term]);if(seenScans.has(key))continue;
   seenScans.add(key);jobs.push({kind:'explore',store:c.store,country,term,campaignId:c.id});
  }
 }
 return {day,jobs,sourceLimits:await asoLimitStates(db)};
}
async function asoCollect(db,scope,day,body,kind){
 if(day!==observedDay(now()))throw problem(409,'Đã đổi ngày quét.');
 const scan=kind!=='listing',value=scan?asoTerm(body.term):validId(scope.store,body.appId);
 if(kind==='explore'){
  const row=await sql(db,'SELECT * FROM aso_campaigns WHERE id=? AND store=? AND active=1',String(body.campaignId||''),scope.store).first();
  const c=row&&asoDecode(row);
  if(!c||!c.markets.includes(scope.country)||!(await asoExploreTerms(db,c,scope.country,day)).includes(value))throw problem(409,'Từ khóa nằm ngoài lượt khám phá hôm nay.');
 }else{
  const clause=scan?'EXISTS(SELECT 1 FROM json_each(c.terms) WHERE value=?)':'(c.app_id=? OR EXISTS(SELECT 1 FROM json_each(c.peers) WHERE value=?))';
  const member=await sql(db,'SELECT 1 AS ok FROM aso_campaigns c WHERE active=1 AND store=? AND EXISTS(SELECT 1 FROM json_each(c.markets) WHERE value=?) AND '+clause+' LIMIT 1',scope.store,scope.country,value,...(scan?[]:[value])).first();
  if(!member)throw problem(409,'Mục này chưa nằm trong lịch theo dõi đang bật.');
 }
 if(!scan){
  const cached=await sql(db,'SELECT id,origin FROM rival_snapshots WHERE store=? AND country=? AND app_id=? AND data_day=? ORDER BY observed_at DESC,id DESC LIMIT 1',scope.store,scope.country,value,day).first();
  if(cached)return {...cached,cached:true,appId:value,day};
  return asoGuardSource(db,scope,day,kind,value,()=>captureListing(db,scope,{appId:value},day,true));
 }
 const range=[scope.store,scope.country,value,localMidnight(day),localMidnight(shiftDay(day,1))];
 const query='SELECT id,observed_at FROM keyword_scans WHERE store=? AND country=? AND term_key=? AND observed_at>=? AND observed_at<? ORDER BY observed_at DESC,id LIMIT 1';
 const prior=await sql(db,query,...range).first();
 if(prior)return {id:prior.id,day,cached:true};
 return asoGuardSource(db,scope,day,kind,value,async()=>{
 const rows=await fetchKeyword(scope,value),at=now();
 if(day!==observedDay(at))throw problem(409,'Đã đổi ngày trong lúc lấy nguồn.');
 const id=await hash(JSON.stringify(['aso-scan',scope.store,scope.country,day,value]));
 await sql(db,'INSERT OR IGNORE INTO keyword_scans(id,store,country,term,term_key,observed_at,result_json) VALUES(?,?,?,?,?,?,?)',id,scope.store,scope.country,value,value,at,JSON.stringify(rows)).run();
 return {id,day,depth:rows.length};
 });
}
const asoRank = (entry,id) => entry?.ranks?.[id]??null;
function asoObservation(row,ids){
 const rows=JSON.parse(row.result_json);
 return {id:row.id,day:row.d,at:row.observed_at,term:row.term_key,depth:rows.length,ranks:Object.fromEntries(ids.map(id=>[id,rankOf(rows,id)]))};
}
function asoOvertakes(previous,current,target,peers){
 if(!previous?.depth||!current?.depth)return [];
 const ahead=(a,b,obs)=>asoRank(obs,a)!==null && (asoRank(obs,b)===null||asoRank(obs,a)<asoRank(obs,b));
 return peers.filter(peer=>ahead(target,peer,previous)&&ahead(peer,target,current));
}
function asoKeywordScores(rows,term,appId,peers){
 const sample=rows.slice(0,10),tokens=asoTerm(term).split(' ');
 const aligned=sample.filter(r=>tokens.every(t=>asoTerm(r.name).includes(t))).length;
 const peerRanks=peers.map(id=>rankOf(rows,id)).filter(r=>r!=null);
 const rank=rankOf(rows,appId);
 const difficulty=sample.length?Math.round(100*aligned/sample.length):null;
 const potential=peerRanks.length?Math.round(55*(1-(Math.min(...peerRanks)-1)/Math.max(1,rows.length))+45*peerRanks.length/peers.length):null;
 return {rank,peerRanks,difficulty,potential,gap:rank===null&&peerRanks.length>0,
  priority:potential!==null&&difficulty!==null?Math.round((potential*.65+(100-difficulty)*.35)*(rank===null?1:.6)):null};
}
function asoBeforeAfter(points,eventDay,windowDays,appId,asOf){
 const before=shiftDay(eventDay,-windowDays),end=shiftDay(eventDay,windowDays-1);
 const summarize=samples=>{
  const ranks=samples.map(p=>asoRank(p,appId)).filter(r=>r!=null);
  return {observed:samples.length,ranked:ranks.length,mean:ranks.length?Math.round(10*ranks.reduce((a,b)=>a+b,0)/ranks.length)/10:null};
 };
 const pre=summarize(points.filter(p=>p.day>=before&&p.day<eventDay));
 const post=summarize(points.filter(p=>p.day>=eventDay&&p.day<=end&&p.day<=asOf));
 return {windowDays,pre,post,elapsed:end<=asOf,delta:pre.mean!=null&&post.mean!=null?Math.round(10*(pre.mean-post.mean))/10:null};
}
function asoSeeds(titles,used){
 const counts=new Map();
 for(const {title,id} of titles){
  const words=asoTerm(title).match(/[\p{L}\p{N}]+/gu)||[];
  for(let i=0;i<words.length;i++)for(const length of [2,3]){
   if(i+length>words.length)continue;
   const phrase=words.slice(i,i+length).join(' ');
   if(phrase.length<4||phrase.length>60||used.has(phrase))continue;
   if(!counts.has(phrase))counts.set(phrase,new Set());
   counts.get(phrase).add(id);
  }
 }
 return [...counts].sort((a,b)=>b[1].size-a[1].size||a[0].length-b[0].length||a[0].localeCompare(b[0])).slice(0,16).map(([term,ids])=>({term,ids:[...ids]}));
}
async function asoExploreTerms(db,c,country,day){
 // One latest prior-day title per followed competitor. A day's rotation is stable across retries.
 const records=await list(db,`SELECT j.value AS id,(
  SELECT json_extract(profile,'$.title') FROM rival_snapshots r WHERE r.store=? AND r.country=?
   AND r.app_id=j.value AND r.data_day<? ORDER BY r.data_day DESC,r.observed_at DESC,r.id DESC LIMIT 1) AS title
  FROM json_each(?) j`,c.store,country,day,JSON.stringify(c.peers));
 return asoRotateTerms(records.filter(r=>r.title),c.terms,day);
}
function asoRotateTerms(records,terms,day){
 const seeds=asoSeeds(records,new Set(terms));
 if(!seeds.length)return [];
 const start=(Math.floor(Date.parse(day)/86400000)*2)%seeds.length;
 return Array.from({length:Math.min(2,seeds.length)},(_,i)=>seeds[(start+i)%seeds.length].term);
}
async function asoBoard(db,day,b){
 const campaigns=(await list(db,'SELECT * FROM aso_campaigns ORDER BY updated_at DESC,id')).map(asoDecode);
 const c=b.campaignId?campaigns.find(v=>v.id===b.campaignId):campaigns[0];
 if(!c&&b.campaignId)throw problem(404,'Không tìm thấy nhóm ASO.');
 if(!c)return {campaigns,selected:null,day};
 const country=c.markets.includes(b.market)?b.market:c.markets[0],term=c.terms.includes(asoTerm(b.focusTerm))?asoTerm(b.focusTerm):c.terms[0];
 const period=Number(b.period||30);
 if(![7,30,90].includes(period))throw problem(422,'Khoảng thời gian hỗ trợ là 7, 30 hoặc 90 ngày.');
 const since=shiftDay(day,1-period),earliest=shiftDay(since,-28),stop=localMidnight(shiftDay(day,1)),ids=[c.appId,...c.peers];
 const daily=`SELECT id,term_key,observed_at,result_json,date(observed_at,'+7 hours') AS d,
  row_number() OVER(PARTITION BY term_key,date(observed_at,'+7 hours') ORDER BY observed_at DESC,id DESC) AS day_row
  FROM keyword_scans WHERE store=? AND country=? AND observed_at>=? AND observed_at<?`;
 const [historyRows,latestRows,discoveryRows,listingRows,peerTitles]=await Promise.all([
  list(db,'WITH daily AS ('+daily+' AND term_key=?) SELECT * FROM daily WHERE day_row=1 ORDER BY d',c.store,country,localMidnight(earliest),stop,term),
  list(db,'WITH daily AS ('+daily+` AND term_key IN (SELECT value FROM json_each(?))), ranked AS (
   SELECT *,row_number() OVER(PARTITION BY term_key ORDER BY d DESC) AS pos FROM daily WHERE day_row=1)
   SELECT * FROM ranked WHERE pos<=2 ORDER BY d DESC`,c.store,country,localMidnight(since),stop,JSON.stringify(c.terms)),
  list(db,`WITH ranked AS (
   SELECT id,term_key,observed_at,result_json,date(observed_at,'+7 hours') AS d,
   row_number() OVER(PARTITION BY term_key ORDER BY observed_at DESC,id DESC) AS pos FROM keyword_scans
   WHERE store=? AND country=? AND observed_at>=? AND observed_at<?)
   SELECT * FROM ranked WHERE pos=1 ORDER BY observed_at DESC,term_key LIMIT 150`,c.store,country,localMidnight(shiftDay(day,-29)),stop),
  list(db,`WITH daily AS (
   SELECT id,data_day,observed_at,profile,row_number() OVER(PARTITION BY data_day ORDER BY observed_at DESC,id DESC) AS n
   FROM rival_snapshots WHERE store=? AND country=? AND app_id=? AND data_day<=? AND (data_day>=? OR data_day=(
      SELECT MAX(data_day) FROM rival_snapshots WHERE store=? AND country=? AND app_id=? AND data_day<?)))
   SELECT id,data_day,observed_at,profile FROM daily WHERE n=1 ORDER BY data_day DESC`,c.store,country,c.appId,day,since,c.store,country,c.appId,since),
  list(db,`WITH candidates AS (
    SELECT r.app_id AS id,json_extract(r.profile,'$.title') AS title,r.observed_at AS at FROM rival_snapshots r WHERE r.store=? AND r.country=? AND r.observed_at<? AND r.app_id IN (SELECT value FROM json_each(?))
    UNION ALL SELECT e.app_id,e.title,t.observed_at FROM trending_chart_entries e JOIN trending_charts t ON t.id=e.chart_id WHERE t.store=? AND t.country=? AND t.observed_at<? AND e.app_id IN (SELECT value FROM json_each(?))
   ), ranked AS (SELECT *,row_number() OVER(PARTITION BY id ORDER BY at DESC,title) AS pos FROM candidates)
   SELECT id,title FROM ranked WHERE pos=1`,c.store,country,stop,JSON.stringify(ids),c.store,country,stop,JSON.stringify(ids))
 ]);
 const points=historyRows.map(row=>asoObservation(row,ids)),history=points.filter(p=>p.day>=since);
 const timeline=rivalTimeline(listingRows.map(r=>({...r,profile:JSON.parse(r.profile)})));
 const events=timeline.updates.map(e=>{
  const eventDay=observedDay(e.at);
  return {day:eventDay,previousDay:observedDay(e.before),changes:e.changes,windows:[7,14,28].map(w=>asoBeforeAfter(points,eventDay,w,c.appId,day))};
 });
 const matrix=c.terms.map(t=>{
  const pair=latestRows.filter(r=>r.term_key===t),current=pair[0]&&asoObservation(pair[0],ids),previous=pair[1]&&asoObservation(pair[1],ids);
  return {term:t,current,previous,alerts:asoOvertakes(previous,current,c.appId,c.peers)};
 });
 const candidates=[],titleMap=new Map(peerTitles.map(v=>[v.id,v.title]));
 for(const row of discoveryRows){
  const rows=JSON.parse(row.result_json);
  const scored=asoKeywordScores(rows,row.term_key,c.appId,c.peers);
  for(const r of rows)if(ids.includes(r.id)&&!titleMap.has(r.id))titleMap.set(r.id,r.name);
  if(scored.peerRanks.length)candidates.push({...scored,term:row.term_key,day:row.d,depth:rows.length,id:row.id,tracked:c.terms.includes(row.term_key)});
 }
 candidates.sort((a,b)=>Number(b.gap)-Number(a.gap)||b.priority-a.priority||a.term.localeCompare(b.term));
 const alerts=[];
 for(let i=1;i<history.length;i++)for(const peer of asoOvertakes(history[i-1],history[i],c.appId,c.peers))alerts.push({day:history[i].day,before:history[i-1].day,peer});
 return {campaigns,selected:c.id,sourcePacing:await asoSourceStatus(db,c,country,day),appTitles:Object.fromEntries(titleMap),country,term,period,day,since,matrix,history,events,alerts,candidates:candidates.slice(0,40),
  researched:discoveryRows.length,seeds:asoSeeds([...titleMap].filter(([id])=>c.peers.includes(id)).map(([id,title])=>({id,title})),new Set([...discoveryRows.map(v=>v.term_key),...c.terms]))};
}
async function asoApi(db,scope,day,b,path,reading){
 const current=observedDay(now()),date=day||current;
 const timestamp=Date.parse(date+'T00:00:00Z');
 if(!Number.isFinite(timestamp)||new Date(timestamp).toISOString().slice(0,10)!==date||date>current)throw problem(422,'Chọn ngày quan sát hợp lệ.');
 if(reading&&path==='/aso-board')return asoBoard(db,date,b);
 if(reading&&path==='/aso-plan')return asoPlan(db,current,b.campaignId||null);
 if(!reading&&path==='/aso-save')return asoSave(db,scope,b);
 if(!reading&&['/aso-scan','/aso-listing','/aso-explore'].includes(path))return asoCollect(db,scope,date,b,path.slice(5));
 throw problem(405,'Phương thức ASO không phù hợp.');
}
