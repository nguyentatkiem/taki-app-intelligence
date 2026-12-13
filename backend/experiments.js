// A country/day edition freezes all scored ideas, including those the team never tests.
const experimentDecisions=['continue','iterate','stop'];
const experimentSelect=`SELECT e.*,b.idea_name,b.market_score,b.evidence_score,t.frozen_at
 FROM mvp_experiments e JOIN mvp_briefs b USING(country,brief_day,idea_key)
 JOIN mvp_editions t USING(country,brief_day)`;

function experimentDay(value,label){
 const date=required(value,10,label);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw problem(422,'Ngày cần có dạng YYYY-MM-DD.');
 return nicheDay(date);
}
function experimentBound(value,min,max,field){
 if(!Number.isSafeInteger(value)||value<min||value>max)throw problem(422,'Kiểm tra '+field+' trong khoảng '+min+'–'+max+'.');
 return value;
}
function experimentId(value){
 if(typeof value!=='string'||!/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(value))throw problem(422,'Mã thử nghiệm không hợp lệ.');
 return value;
}
async function experimentRecord(db,country,id,withBrief=false){
 const sqlText=withBrief?experimentSelect.replace('SELECT e.*','SELECT b.brief,e.*'):experimentSelect;
 return sql(db,sqlText+' WHERE e.country=? AND e.id=?',country,id).first();
}
async function experimentStart(db,country,b){
 const id=experimentId(b.id),day=experimentDay(b.briefDay,'ngày phiếu'),key=required(b.key,80,'ý tưởng');
 const owner=required(b.owner,100,'người phụ trách'),hypothesis=required(b.hypothesis,1000,'phép thử và điều kiện thành công');
 const start=experimentDay(b.startDay,'ngày bắt đầu');
 if(start<day)throw problem(422,'Ngày thử nghiệm phải từ ngày dữ liệu của phiếu trở đi.');
 const same=row=>row&&row.brief_day===day&&row.idea_key===key&&row.start_day===start&&row.owner===owner&&row.hypothesis===hypothesis;
 const old=await experimentRecord(db,country,id);
 if(old){if(same(old))return {id,revision:old.revision};throw problem(409,'Mã này đã được dùng cho một thử nghiệm khác.');}
 const edition=await sql(db,'SELECT token FROM mvp_editions WHERE country=? AND brief_day=?',country,day).first();
 const ops=[],stamp=now();
 if(!edition){
  const board=await validationBoard(db,country,day);
  if(board.day!==day||!board.cards.some(c=>c.key===key))throw problem(404,'Chưa có phiếu cho ý tưởng, thị trường và ngày đã chọn.');
  const token=crypto.randomUUID(),rows=board.cards.map(c=>({key:c.key,name:c.name,market:c.marketScore,evidence:c.evidenceScore,brief:validationBrief(board,c)}));
  ops.push(sql(db,'INSERT OR IGNORE INTO mvp_editions(country,brief_day,token,frozen_at) VALUES(?,?,?,?)',country,day,token,stamp),
    sql(db,`INSERT INTO mvp_briefs(country,brief_day,idea_key,idea_name,market_score,evidence_score,brief)
     SELECT ?,?,value->>'key',value->>'name',value->>'market',value->>'evidence',value->>'brief' FROM json_each(?)
     WHERE EXISTS(SELECT 1 FROM mvp_editions WHERE country=? AND brief_day=? AND token=?)`,country,day,JSON.stringify(rows),country,day,token));
 }
 // Insert only against the winning frozen edition under concurrent starts.
 ops.push(sql(db,`INSERT OR IGNORE INTO mvp_experiments(id,country,brief_day,idea_key,owner,start_day,hypothesis,created_at)
  SELECT ?,country,brief_day,idea_key,?,?,?,? FROM mvp_briefs WHERE country=? AND brief_day=? AND idea_key=?`,id,owner,start,hypothesis,stamp,country,day,key));
 await db.batch(ops);
 const saved=await experimentRecord(db,country,id);
 if(!saved)throw problem(409,'Ý tưởng không có trong bộ phiếu đã chốt hoặc mã thử nghiệm đã được dùng.');
 if(!same(saved))throw problem(409,'Mã này đã được dùng cho một thử nghiệm khác.');
 return {id,revision:saved.revision};
}
async function experimentFinish(db,country,b){
 const id=experimentId(b.id),revision=experimentBound(b.revision,1,2147483647,'phiên bản');
 const day=experimentDay(b.resultDay,'ngày đo kết quả'),sample=experimentBound(b.sample,0,1000000,'số lượt người thử');
 const completed=experimentBound(b.completed,0,sample,'số lượt tự hoàn thành'),paid=experimentBound(b.paid,0,sample,'số lượt thực trả tiền');
 if(!experimentDecisions.includes(b.decision))throw problem(422,'Chọn quyết định tiếp tục, sửa rồi thử lại hoặc dừng.');
 const evidence=required(b.evidence,1500,'bằng chứng và căn cứ quyết định');
 const current=await experimentRecord(db,country,id);
 if(!current)throw problem(404,'Không tìm thấy thử nghiệm ở thị trường này.');
 if(day<current.start_day)throw problem(422,'Ngày kết quả phải từ ngày bắt đầu trở đi.');
 const same=row=>row&&row.result_day===day&&row.sample===sample&&row.completed===completed&&row.paid===paid&&row.decision===b.decision&&row.evidence===evidence;
 if(same(current))return {id,revision:current.revision};
 await sql(db,`UPDATE mvp_experiments SET result_day=?,sample=?,completed=?,paid=?,decision=?,evidence=?,result_at=?,revision=revision+1
   WHERE id=? AND country=? AND revision=? AND result_day IS NULL`,day,sample,completed,paid,b.decision,evidence,now(),id,country,revision).run();
 const row=await experimentRecord(db,country,id);
 if(!same(row))throw problem(409,'Thử nghiệm đã chốt kết quả hoặc phiên bản đã đổi. Tải lại để xem.');
 return {id,revision:row.revision};
}
async function experimentCardResults(db,country,day){
 const rows=await list(db,`WITH trials AS (
  SELECT idea_key,CASE WHEN result_day<=? THEN decision END final_decision,
   CASE WHEN result_day<=? THEN sample END n,CASE WHEN result_day<=? THEN completed END c,CASE WHEN result_day<=? THEN paid END p,
   ROW_NUMBER() OVER(PARTITION BY idea_key ORDER BY CASE WHEN result_day<=? THEN result_day END DESC,result_at DESC,id DESC) recent
  FROM mvp_experiments WHERE country=? AND start_day<=? AND brief_day<=?)
  SELECT idea_key,COUNT(*) started,COUNT(n) tested,SUM(n) sample,SUM(c) completed,SUM(p) paid,
    MAX(CASE WHEN recent=1 THEN final_decision END) decision FROM trials GROUP BY idea_key`,day,day,day,day,day,country,day,day);
 return new Map(rows.map(row=>[row.idea_key,row]));
}
async function experimentReport(db,country,args={}){
 const limit=experimentBound(args.limit??10,1,50,'số ý tưởng'),day=args.day?experimentDay(args.day,'ngày phiếu'):null;
 const dateFilter=day?' AND brief_day=?':'',scope=day?[country,day]:[country];
 const rows=await list(db,`WITH editions AS (
    SELECT b.*,t.frozen_at,ROW_NUMBER() OVER(PARTITION BY idea_key ORDER BY t.frozen_at,b.brief_day) AS ord
    FROM mvp_briefs b JOIN mvp_editions t USING(country,brief_day) WHERE country=?${dateFilter}),
  outcomes AS (SELECT idea_key,COUNT(*) started,COUNT(result_day) tested,
    SUM(sample) sample,SUM(completed) completed,SUM(paid) paid
    FROM mvp_experiments WHERE country=?${dateFilter} GROUP BY idea_key)
   SELECT b.idea_key,b.idea_name,b.brief_day,b.frozen_at,b.evidence_score,b.market_score,
    COALESCE(o.started,0) started,COALESCE(o.tested,0) tested,o.sample,o.completed,o.paid
   FROM editions b LEFT JOIN outcomes o USING(idea_key) WHERE b.ord=1
   ORDER BY b.evidence_score DESC,b.market_score DESC,b.idea_key LIMIT ?`,...scope,...scope,limit);
 const listed=rows.map(r=>({...r,payingRate:r.sample?r.paid/r.sample:null}));
 return {country,briefDay:day,limit,ranking:'Điểm bằng chứng của phiếu chốt đầu tiên trong phạm vi, tiếp đến điểm thị trường. Kết quả là lượt tham gia cộng qua các phép thử đã chốt gắn với các phiếu trong phạm vi; một người có thể tham gia nhiều lần.',ideas:listed,
   withOutcomes:listed.filter(x=>x.tested>0).length,withPayers:listed.filter(x=>x.paid>0).length};
}
async function experimentBoard(db,country,day,b){
 const offset=experimentBound(b.offset??0,0,1000000,'vị trí danh sách');
 const briefDay=day?experimentDay(day,'ngày phiếu'):null;
 let selectedDay=briefDay;
 if(!selectedDay){
  const latest=await sql(db,"SELECT MAX(day) AS day FROM (SELECT MAX(data_day) AS day FROM trending_charts WHERE country=? AND collection IN ('top_paid','top_grossing') UNION ALL SELECT MAX(brief_day) AS day FROM mvp_editions WHERE country=?)",country,country).first();
  selectedDay=latest?.day||observedDay(now());
 }
 const [frozen,report,rows]=await Promise.all([
  list(db,'SELECT idea_key AS key,idea_name AS name,market_score AS marketScore,evidence_score AS evidenceScore FROM mvp_briefs WHERE country=? AND brief_day=? ORDER BY evidence_score DESC,market_score DESC,idea_key',country,selectedDay),
  experimentReport(db,country,{day:briefDay}),
  list(db,experimentSelect+' WHERE e.country=?'+(briefDay?' AND e.brief_day=?':'')+' ORDER BY e.created_at DESC,e.id DESC LIMIT 21 OFFSET ?',country,...(briefDay?[briefDay]:[]),offset)]);
 let ideas=frozen;
 if(!frozen.length){
  const live=await validationBoard(db,country,selectedDay);
  ideas=live.cards.map(({key,name,marketScore,evidenceScore})=>({key,name,marketScore,evidenceScore}));
 }
 return {country,briefDay:selectedDay,frozen:!!frozen.length,ideas,report,offset,more:rows.length>20,trials:rows.slice(0,20)};
}
async function experimentApi(db,scope,day,body,path,reading){
 const country=scope.country;
 if(reading&&path==='/experiments')return experimentBoard(db,country,day,body);
 if(reading&&path==='/experiment-report')return experimentReport(db,country,{...body,day});
 if(reading&&path==='/experiment-detail'){
  const record=await experimentRecord(db,country,experimentId(body.id),true);
  if(!record)throw problem(404,'Không tìm thấy thử nghiệm.');
  return record;
 }
 if(!reading&&path==='/experiment-start')return experimentStart(db,country,body);
 if(!reading&&path==='/experiment-finish')return experimentFinish(db,country,body);
 throw problem(405,'Phương thức thử nghiệm không phù hợp.');
}
