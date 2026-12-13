// All campaign traffic for a store shares one limiter, including both VN and US.
function asoRetryAt(header,stamp) {
 const value=String(header||'').trim();
 let next;
 if(/^\d+$/.test(value))next=stamp+Number(value)*1000;
 else if(value)next=Date.parse(value);
 if(!Number.isFinite(next)||next<stamp)next=stamp+15*60000;
 // A malformed extreme numeric value must not cause immediate retries or an invalid Date.
 if(next>Date.UTC(9999,11,31))next=Date.UTC(9999,11,31);
 return new Date(Math.max(stamp+4000,next)).toISOString();
}
async function asoLimitStates(db){
 return list(db,`SELECT store,retry_at AS retryAt,reason FROM aso_source_limits WHERE retry_at>? ORDER BY store`,now());
}
async function asoSourceStatus(db,c,country,day){
 const gate=await sql(db,'SELECT retry_at AS retryAt,reason FROM aso_source_limits WHERE store=? AND retry_at>?',c.store,now()).first();
 const failures=await list(db,`SELECT country,kind,item,reason,attempted_at AS attemptedAt FROM aso_source_failures
  WHERE store=? AND day=? AND country=? AND ((kind='scan' AND item IN (SELECT value FROM json_each(?)))
    OR (kind='listing' AND item IN (SELECT value FROM json_each(?)))) ORDER BY attempted_at DESC,item`,
    c.store,day,country,JSON.stringify(c.terms),JSON.stringify([c.appId,...c.peers]));
 const listings=await list(db,`SELECT DISTINCT app_id AS appId FROM rival_snapshots
  WHERE store=? AND country=? AND data_day=? AND app_id IN (SELECT value FROM json_each(?))`,
  c.store,country,day,JSON.stringify([c.appId,...c.peers]));
 return {store:c.store,day,listingIds:listings.map(row=>row.appId),state:gate?'cooldown':'ready',retryAt:gate?.retryAt||null,reason:gate?.reason||'',failures};
}
async function asoGuardSource(db,scope,day,kind,item,collect){
 const store=scope.store,stamp=now(),owner=crypto.randomUUID(),until=new Date(Date.parse(stamp)+120000).toISOString();
 const lease=await sql(db,`INSERT INTO aso_source_limits(store,lease_id,lease_until) VALUES(?,?,?)
  ON CONFLICT(store) DO UPDATE SET lease_id=excluded.lease_id,lease_until=excluded.lease_until
  WHERE retry_at<=? AND lease_until<=?`,store,owner,until,stamp,stamp).run();
 if(!lease.meta.changes){
  const state=await sql(db,'SELECT retry_at AS retryAt FROM aso_source_limits WHERE store=?',store).first();
  if(state?.retryAt>stamp)throw problem(429,'Nguồn tạm giới hạn. Có thể thử lại từ '+state.retryAt+'.');
  throw problem(409,'Nguồn ASO đang có một lượt quét. Hãy đợi lượt này hoàn tất.');
 }
 const args=[day,store,scope.country,kind,item];
 try{
  const result=await collect();
  await sql(db,'DELETE FROM aso_source_failures WHERE day=? AND store=? AND country=? AND kind=? AND item=?',...args).run();
  return result;
 }catch(error){
  const attempt=now(),limited=error.sourceStatus===429;
  const reason=limited?'Nguồn trả về HTTP 429.':error.status?String(error.message).slice(0,220):'Không đọc được nguồn.';
  const failure=sql(db,`INSERT INTO aso_source_failures(day,store,country,kind,item,reason,attempted_at)
   VALUES(?,?,?,?,?,?,?) ON CONFLICT(day,store,country,kind,item) DO UPDATE SET
   reason=excluded.reason,attempted_at=excluded.attempted_at`,...args,reason,attempt);
  if(limited){
   const retryAt=asoRetryAt(error.sourceRetryAfter,Date.parse(attempt));
   await db.batch([failure,sql(db,`UPDATE aso_source_limits SET retry_at=MAX(retry_at,?),reason=? WHERE store=?`,retryAt,reason,store)]);
   throw problem(429,reason+' Có thể thử lại từ '+retryAt+'.');
  }
  await failure.run();
  throw error;
 }finally{
  await sql(db,"UPDATE aso_source_limits SET lease_id='',lease_until='' WHERE store=? AND lease_id=?",store,owner).run();
 }
}
