function appleFeedUrl(input) {
 const scope=scopeOf(input);
 if(scope.store!=='ios')throw problem(400,'Chỉ nhận tệp RSS Apple.');
 const country=scope.country.toLowerCase();
 const genre=categoryMap[scope.category][1];
 if(!genre&&scope.collection!=='top_grossing'){
   const type=scope.collection==='top_paid'?'top-paid':'top-free';
   return `https://rss.marketingtools.apple.com/api/v2/${country}/apps/${type}/100/apps.json`;
 }
 return `https://itunes.apple.com/${country}/rss/${collections[scope.collection][1]}/limit=100${genre?'/genre='+genre:''}/json`;
}
async function importFeed(db,scope,body){
 const expected=appleFeedUrl(scope);
 const feed=body.feed;
 const url=feed?.id?.label??feed?.id;
 if(typeof url!=='string'||url.toLowerCase()!==expected.toLowerCase())throw problem(422,'URL trong tệp khác với bảng hoặc thị trường đã chọn.');
 const raw=expected.startsWith('https://rss.')?
    appleChart(JSON.stringify({feed}),scope.country,scope.collection==='top_free'?'top-free':'top-paid'):
    parseGenreFeed(JSON.stringify({feed}),scope,expected);
 if(raw.rows.length>100)throw problem(422,'Tệp RSS Apple vượt quá 100 vị trí.');
 const stamp=now();
 if(Date.parse(raw.updated)>Date.parse(stamp)+60000||Date.parse(raw.updated)<Date.parse(stamp)-365*86400e3)throw problem(422,'Ngày RSS nằm ngoài khoảng một năm qua.');
 const previous=await findHead(db,scope,observedDay(raw.updated));
 if(previous&&Date.parse(previous.source_updated)>Date.parse(raw.updated))throw problem(409,'Đã có dữ liệu mới hơn cho ngày này.');
 const result=await saveSnapshot(db,scope,raw,stamp,'apple_file');
 await sql(db,`INSERT INTO source_runs(id,scope,started_at,finished_at,status,detail) VALUES(?,?,?,?,'imported',?)`,
   crypto.randomUUID(),scopeKey(scope),stamp,now(),result.id).run();
 const actual=await entries(db,result.id);
 return {...result,matched:actual.length===raw.rows.length,sourceTime:raw.updated,ingestion:'apple_file'};
}
async function updatesDue(db){
 const plan=await readPlan(db);
 const periods=await list(db,'SELECT scope,interval_days FROM scan_settings WHERE enabled=1 AND interval_days>1');
 const intervals=new Map(periods.map(p=>[p.scope,p.interval_days]));
 const latest=await list(db,`SELECT store,country,collection,category,MAX(data_day) AS day FROM trending_charts
   GROUP BY store,country,collection,category`);
 const days=new Map(latest.map(row=>[scopeKey(row),row.day]));
 const today=Date.parse(observedDay(now()));
 const items=plan.filter(scope=>{
   const period=intervals.get(scopeKey(scope))||1;
   const day=days.get(scopeKey(scope));
   return period===1||!day||today-Date.parse(day)>=period*86400e3;
 });
 return {items,total:plan.length,batchSize:4,day:observedDay(now())};
}
