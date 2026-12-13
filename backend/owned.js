// Daily sales (Apple) and monthly country-install files (Play) carry different metrics.
const ownedPlayColumns = {
  'Daily User Installs':'user_installs','Daily User Uninstalls':'user_uninstalls',
  'Daily Device Installs':'device_installs','Daily Device Uninstalls':'device_uninstalls',
  'Daily Device Upgrades':'device_upgrades','Installs on active devices':'active_devices'
};
function ownedFail(message){throw problem(422,message);}
function ownedDay(value,apple=false){
  let date=value;
  if(apple){
    const match=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
    if(match)date=match[3]+'-'+match[1].padStart(2,'0')+'-'+match[2].padStart(2,'0');
  }
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||
    new Date(date).toISOString().slice(0,10)!==date)ownedFail('Ngày báo cáo không hợp lệ.');
  return date;
}
function ownedCells(raw,separator){
  // CSV quotes may contain separators, CRLF or escaped quotes.
  const rows=[];let row=[],field='',quoted=false,closed=false;
  function endField(){row.push(field);field='';closed=false;}
  function endRow(){endField();if(row.some(cell=>cell!==''))rows.push(row);row=[];}
  for(let i=0;i<raw.length;i++){
    const c=raw[i];
    if(quoted){
      if(c==='"'&&raw[i+1]==='"'){field+='"';i++;}
      else if(c==='"'){quoted=false;closed=true;}
      else field+=c;
    }else if(c===separator){endField();}
    else if(c==='\r'||c==='\n'){
      if(c==='\r'&&raw[i+1]==='\n')i++;
      endRow();
    }else if(c==='"'&&field===''&&!closed){quoted=true;}
    else if(closed||c==='"'){ownedFail('Dấu ngoặc kép trong báo cáo không hợp lệ.');}
    else field+=c;
  }
  if(quoted)ownedFail('Tệp báo cáo bị ngắt giữa một trường.');
  endRow();return rows;
}
function ownedReport(body){
  const apple=body.reportType==='apple_sales';
  if(!apple&&body.reportType!=='play_installs')ownedFail('Chọn báo cáo Apple Sales hoặc Google Play Installs.');
  const raw=body.reportText;
  if(typeof raw!=='string'||raw.length<5||raw.length>1150000||raw.includes('\0'))ownedFail('Tệp phải là văn bản báo cáo gốc sau giải nén, tối đa 1,15 triệu ký tự.');
  const vendor=String(body.vendor||'').trim();
  if(apple&&!/^\d{1,18}$/.test(vendor))ownedFail('Điền Vendor Number của báo cáo Apple.');
  const [headers,...source]=ownedCells(raw.replace(/^\uFEFF/,''),apple?'\t':',');
  if(!headers||!source.length)ownedFail('Báo cáo chưa có dòng dữ liệu.');
  const columns=headers.map(s=>s.trim());
  const needed=apple?['SKU','Product Type Identifier','Units','Begin Date','End Date','Country Code','Currency of Proceeds','Apple Identifier','Parent Identifier']:['Date','Package Name','Country'];
  if(apple&&!columns.includes('Developer Proceeds'))needed.push('Developer Proceeds (per unit)');
  if(!needed.every(c=>columns.includes(c))||new Set(columns).size!==columns.length)ownedFail('Sai mẫu báo cáo. Chọn Summary Sales Daily của Apple hoặc Installs theo Country của Play.');
  const playFields=Object.keys(ownedPlayColumns).filter(k=>columns.includes(k));
  if(!apple&&!playFields.length)ownedFail('Thiếu cột chỉ số cài đặt Google Play.');
  let partition=null;
  const values=new Map(),apps=new Map(),regions=new Set();
  const initial=new Set(['1','1F','1T','1E','1EP','1EU']);
  for(const cells of source){
    if(columns.length!==cells.length)ownedFail('Số cột không khớp tiêu đề.');
    const row=Object.fromEntries(columns.map((key,i)=>[key,cells[i].trim()]));
    const day=ownedDay(row[apple?'Begin Date':'Date'],apple);
    if(apple&&ownedDay(row['End Date'],true)!==day)ownedFail('Chỉ chấp nhận Summary Sales theo ngày.');
    const region=row[apple?'Country Code':'Country'].toUpperCase();
    if(!/^[A-Z]{2}$/.test(region))ownedFail('Cần mã quốc gia hai chữ cái tại từng dòng.');
    const key=apple?(row['Parent Identifier']||row.SKU):row['Package Name'];
    if(!key||key.length>2000||(!apple&&!/^[A-Za-z]\w*(?:\.[A-Za-z]\w*)+$/.test(key)))ownedFail('Thiếu hoặc sai mã ứng dụng.');
    const period=apple?day:day.slice(0,7), account=apple?vendor:key;
    if(partition&&(partition.period!==period||partition.account!==account))ownedFail('Mỗi tệp phải khớp một báo cáo đầy đủ theo ngày của Apple hoặc theo app và tháng của Play.');
    partition={period,account};
    if(!apple)apps.set(key,{title:key,id:key});
    else if(!row['Parent Identifier']){
      const id=row['Apple Identifier'];
      if(!/^\d{1,18}$/.test(id))ownedFail('Apple Identifier không hợp lệ.');
      apps.set(key,{title:row.Title||key,id});
    }
    regions.add(region);
    function add(metric,unit,v){
      const group=[day,region,key,metric,unit],g=JSON.stringify(group),prior=values.get(g);
      if(!Number.isFinite(v)||Math.abs(v)>Number.MAX_SAFE_INTEGER)ownedFail('Giá trị chỉ số không hợp lệ.');
      if(!apple&&prior)ownedFail('Báo cáo Play có dòng trùng ngày, app và quốc gia. Hãy dùng đúng chiều Country.');
      if(prior)prior[5]+=v;else values.set(g,[...group,v]);
    }
    if(apple){
      const units=ownedDecimal(row.Units),perUnit=ownedDecimal(row['Developer Proceeds']??row['Developer Proceeds (per unit)']);
      const currency=row['Currency of Proceeds'].toUpperCase();
      if(currency&&!/^[A-Z]{3}$/.test(currency)||!currency&&perUnit!==0)ownedFail('Sai mã tiền tệ của khoản thu.');
      if(initial.has(row['Product Type Identifier']))add('apple_app_units','units',units);
      if(currency)add('apple_proceeds',currency,units*perUnit);
    }else{
      for(const c of playFields){
        if(row[c]==='')continue; // Missing cells are unknown, including in older reports.
        if(!/^\d+$/.test(row[c]))ownedFail('Cột lượt cài đặt phải là số nguyên không âm.');
        add(ownedPlayColumns[c],'count',Number(row[c]));
      }
    }
  }
  if(!values.size)ownedFail('Báo cáo không có chỉ số được hỗ trợ.');
  const rows=[...values.values()].map(([day,region,key,metric,unit,value])=>{
    const app=apps.get(key);return [day,region,key,app?.id||'',app?.title||key,metric,unit,Number(value.toFixed(6))];
  }).sort((a,b)=>JSON.stringify(a.slice(0,7)).localeCompare(JSON.stringify(b.slice(0,7)),'en'));
  return {type:body.reportType,store:apple?'ios':'android',id:JSON.stringify([body.reportType,partition.account,partition.period]),
    ...partition,sourceRows:source.length,rows};
}
function ownedDecimal(value){
  if(typeof value!=='string'||!/^[-+]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(value))ownedFail('Giá trị tiền hoặc số đơn vị không hợp lệ.');
  return Number(value);
}
async function importOwnedReport(db,body){
  const r=ownedReport(body),digest=await hash(JSON.stringify(r.rows)),when=now();
  const insert=sql(db,`INSERT INTO owned_report_partitions(id,report_type,store,period,account_ref,digest,source_rows,imported_at) VALUES(?,?,?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET digest=excluded.digest,source_rows=excluded.source_rows,
    imported_at=CASE WHEN digest=excluded.digest THEN imported_at ELSE excluded.imported_at END`,r.id,r.type,r.store,r.period,r.account,digest,r.sourceRows,when);
  const batch=[insert,sql(db,'DELETE FROM owned_daily_metrics WHERE report_id=?',r.id)];
  for(let i=0;i<r.rows.length;i+=200)batch.push(sql(db,`INSERT INTO owned_daily_metrics(report_id,day,region,app_key,store_id,title,metric,unit,value)
    SELECT ?,value->>0,value->>1,value->>2,value->>3,value->>4,value->>5,value->>6,value->>7 FROM json_each(?)`,r.id,JSON.stringify(r.rows.slice(i,i+200))));
  await db.batch(batch);
  return {period:r.period,store:r.store,sourceRows:r.sourceRows,metrics:r.rows.length};
}
async function ownedBoard(db,body){
  const filters=[],args=[],store=body.ownedStore||'',region=body.ownedRegion||'',key=String(body.ownedApp||'');
  if(store&&!['ios','android'].includes(store))ownedFail('Kho ứng dụng không hợp lệ.');
  if(region&&!/^[A-Z]{2}$/.test(region))ownedFail('Mã thị trường không hợp lệ.');
  if(key.length>2000)ownedFail('Mã app quá dài.');
  for(const [expr,val] of [['p.store=?',store],['d.region=?',region],['d.app_key=?',key],['d.day>=?',body.from],['d.day<=?',body.to]]){
    if(val){if(expr.includes('d.day'))ownedDay(val);filters.push(expr);args.push(val);}
  }
  if(body.from&&body.to&&body.from>body.to)ownedFail('Ngày bắt đầu phải trước ngày kết thúc.');
  const offset=Number(body.offset||0);
  if(!Number.isSafeInteger(offset)||offset<0||offset>1000000)ownedFail('Trang không hợp lệ.');
  const join=' FROM owned_daily_metrics d JOIN owned_report_partitions p ON p.id=d.report_id'+(filters.length?' WHERE '+filters.join(' AND '):'');
  const [apps,regions,imports,summary,rows]=await Promise.all([
    list(db,`SELECT p.store,d.app_key,MAX(CASE WHEN title<>app_key THEN title ELSE '' END) AS title FROM owned_daily_metrics d JOIN owned_report_partitions p ON p.id=d.report_id GROUP BY p.store,d.app_key ORDER BY d.app_key LIMIT 2000`),
    list(db,'SELECT DISTINCT region FROM owned_daily_metrics ORDER BY region'),
    list(db,'SELECT report_type,store,period,source_rows,imported_at FROM owned_report_partitions ORDER BY imported_at DESC LIMIT 12'),
    list(db,`SELECT p.store,d.metric,d.unit,CASE WHEN d.metric='active_devices' THEN NULL ELSE ROUND(SUM(d.value),6) END AS total,MIN(d.day) AS first_day,MAX(d.day) AS last_day,COUNT(*) AS points`+join+' GROUP BY p.store,d.metric,d.unit ORDER BY p.store,d.metric,d.unit',...args),
    list(db,`SELECT p.store,p.account_ref,d.*`+join+' ORDER BY day DESC,p.store,d.region,app_key,metric,unit,p.account_ref LIMIT 81 OFFSET ?',...args,offset)
  ]);
  // Join ranks to the requested page only. Cache the current revision so an app removed in a revision has no rank.
  const rankRows=rows.slice(0,80);
  if(rankRows.length){
    const ids=rankRows.map((r,i)=>[i,r.store,r.region,r.day,r.store_id]);
    const ranks=await list(db,`WITH input AS (SELECT value->>0 AS pos,value->>1 AS store,value->>2 AS region,value->>3 AS day,value->>4 AS id FROM json_each(?))
       SELECT i.pos,e.rank FROM input i LEFT JOIN trending_chart_entries e ON e.app_id=i.id AND e.chart_id=(SELECT c.id FROM trending_charts c
        WHERE c.store=i.store AND c.country=i.region AND c.data_day=i.day AND c.collection='top_free' AND c.category='all' ORDER BY COALESCE(c.source_updated,c.observed_at) DESC,c.observed_at DESC,c.id DESC LIMIT 1)`,JSON.stringify(ids));
    for(const x of ranks)rankRows[x.pos].rank=x.rank;
  }
  return {apps,regions:regions.map(r=>r.region),imports,summary,rows:rankRows.map(({report_id,account_ref,...r})=>r),offset,more:rows.length>80};
}
