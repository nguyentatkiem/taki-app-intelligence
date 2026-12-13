// Point estimates scale an observed daily reference to the target rank.
// One independent reference per control app, regardless of its number of observed days.
function medianOf(values){
 const v=[...values].sort((a,b)=>a-b);
 return (v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2;
}
function forecastRange(values){
 if(!values.length)return null;
 const sorted=[...values].sort((a,b)=>a-b);
 const n=sorted.length;
 // Two-sided, distribution-free median interval from the binomial sign test.
 let mass=2**(-n),tail=0,k=0;
 while(k<n/2&&tail+mass<=0.025){
  tail+=mass;
  mass*= (n-k)/(k+1);
  k++;
 }
 const round=x=>Math.round(x*100)/100;
 const interval=k?{low:round(sorted[k-1]),high:round(sorted[n-k]),coverage:1-2*tail}:null;
 return {n,low:round(sorted[0]),point:round(medianOf(sorted)),high:round(sorted[n-1]),interval};
}
async function forecast(db,scope,requested,body){
 const appId=validId(scope.store,body.appId),currency=String(body.currency||'VND').toUpperCase();
 const cutoff=nicheDay(requested);
 if(!/^[A-Z]{3}$/.test(currency))throw problem(422,'Mã tiền tệ gồm ba chữ cái.');
 const exponent=body.exponent??1;
 if(typeof exponent!=='number'||!Number.isFinite(exponent)||exponent<0.1||exponent>2)throw problem(422,'Hệ số hạng cần từ 0,1 đến 2.');
 const from=shiftDay(cutoff,-29);
 const args=[...scopeFields(scope),from,cutoff];
 const heads='WITH observed AS (SELECT id,data_day,source,ROW_NUMBER() OVER(PARTITION BY data_day ORDER BY COALESCE(source_updated,observed_at) DESC,observed_at DESC,id DESC) n FROM trending_charts WHERE '+dimensions+' AND data_day BETWEEN ? AND ?) ';
 const [history,owned,providers]=await Promise.all([
  list(db,heads+'SELECT c.id,c.data_day day,c.source,e.rank,e.title FROM observed c JOIN trending_chart_entries e ON c.id=e.chart_id WHERE n=1 AND e.app_id=? ORDER BY day',...args,appId),
  list(db,heads+'SELECT c.data_day day,c.source,e.app_id appId,e.rank, d.metric, d.value, d.unit FROM observed c JOIN trending_chart_entries e ON e.chart_id=c.id JOIN owned_daily_metrics d ON d.day=c.data_day AND d.store_id=e.app_id JOIN owned_report_partitions p ON p.id=d.report_id WHERE c.n=1 AND d.region=? AND p.store=? AND e.app_id<>? AND d.metric IN (?,?) AND d.value>=0 ORDER BY day,e.app_id',...args,scope.country,scope.store,appId,scope.store==='ios'?'apple_app_units':'user_installs','apple_proceeds'),
  list(db,'SELECT provider,metric,currency,point,low,high,method,source_url,confidence,period FROM market_monthly WHERE country=? AND store=? AND app_id=? AND period=? ORDER BY metric,provider',scope.country,scope.store,appId,cutoff.slice(0,7))
 ]);
 if(!history.length)throw problem(409,'App chưa có thứ hạng trong 30 ngày của bảng này.');
 const last=history.at(-1);
 const ranks=history.filter(h=>h.source===last.source);
 const manual=body.anchors??[];
 if(!Array.isArray(manual)||manual.length>200)throw problem(422,'Mỗi lần dùng tối đa 200 app tham chiếu.');
 const controls=new Map();
 if(!manual.length) {
  for(const r of owned){
   if(r.source!==last.source||r.metric==='apple_proceeds'&&r.unit!==currency)continue;
   const ref=controls.get(r.appId)||{appId:r.appId,downloads:[],revenue:[]};
   ref[r.metric==='apple_proceeds'?'revenue':'downloads'].push(r.value*r.rank**exponent);
   controls.set(r.appId,ref);
  }
 }
 for(const row of manual){
  const id=validId(scope.store,row.appId);
  if(id===appId||controls.has(id)||!Number.isInteger(row.rank)||row.rank<1||row.rank>200||
    (row.downloads==null&&row.revenue==null))throw problem(422,'Mỗi mốc cần một app khác nhau, khác app mục tiêu, có hạng từ 1 đến 200 và ít nhất một chỉ số.');
  const ref={appId:id,downloads:[],revenue:[]};
  for(const key of ['downloads','revenue']){
   if(row[key]==null)continue;
   if(typeof row[key]!=='number'||!Number.isFinite(row[key])||row[key]<0||row[key]>1e12)throw problem(422,'Giá trị tham chiếu phải từ 0 đến 10¹².');
   ref[key].push(row[key]*row.rank**exponent);
  }
  controls.set(id,ref);
 }
 if(controls.size>500)throw problem(422,'Cần thu hẹp nhóm so sánh còn tối đa 500 app.');
 const source=manual.length?required(body.source,200,'nguồn mốc tham chiếu'):'Báo cáo App của tôi · '+(scope.store==='ios'?'lượt tải ứng dụng và khoản thu nhà phát triển':'lượt người dùng cài lần đầu');
 const output={};
 for(const key of ['downloads','revenue']){
  const coefficients=[...controls.values()].filter(x=>x[key].length).map(x=>medianOf(x[key]));
  const weight=ranks.reduce((sum,h)=>sum+h.rank**(-exponent),0);
  const summary=multiple=>forecastRange(coefficients.map(x=>x*multiple));
  output[key]={daily:summary(last.rank**(-exponent)),observed:summary(weight),month:summary(weight*30/ranks.length)};
 }
 const result={scope,appId,currency,title:last.title,day:cutoff,from,latest:last,days:ranks.length,exponent,source,
  anchors:manual,referenceCount:controls.size,history:ranks.map(({day,id,rank})=>({day,id,rank})),providers,...output};
 if(body.save){
  if(!output.downloads.daily&&!output.revenue.daily)throw problem(409,'Cần có ít nhất một mốc để lưu kịch bản.');
  const encoded=JSON.stringify(result),id=await hash(encoded);
  await sql(db,'INSERT OR IGNORE INTO factory_estimates VALUES(?,?,?,?,?,?,?)',id,scope.country,scope.store,appId,cutoff,now(),encoded).run();
  result.id=id;
 }
 return result;
}
