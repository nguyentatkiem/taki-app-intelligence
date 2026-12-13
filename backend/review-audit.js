// Corrections remain separate from immutable store captures. An edited source starts a fresh decision chain.
const auditTopics=[...Object.keys(topicTraining),'Chất lượng hình ảnh','Chưa rõ'];
const auditKey=(ref,reviewId,idea,stars,text)=>JSON.stringify([ref,String(reviewId),idea,stars,text]);

async function auditIndex(db,country,refs){
 if(!refs.length)return new Map();
 const rows=await list(db,`SELECT a.* FROM review_audit_decisions a JOIN json_each(?) j ON j.value=a.store||'|'||a.app_id
   WHERE a.country=? AND a.revision=(SELECT max(v.revision) FROM review_audit_decisions v WHERE v.evidence_key=a.evidence_key)`,JSON.stringify(refs),country);
 return new Map(rows.map(r=>[auditKey(moneyKey(r.store,r.app_id),r.review_id,r.idea_key,r.source_stars,r.source_text),r]));
}
function auditApply(q,idea,decisions){
 const a=decisions.get(auditKey(q.ref,q.reviewId,idea,q.stars,q.text));
 q.aligned=a?Boolean(a.relevant):Boolean(q.match);
 if(a){
  q.topic=a.topic;
  q.audit={topic:a.topic,relevant:Boolean(a.relevant),reason:a.reason,reviewer:a.reviewer,at:a.decided_at,
   revision:a.revision,originalTopic:a.model_topic,originalMatch:a.model_match};
 }
 return q;
}
function auditMeasures(quotes){
 const reviewed=quotes.filter(q=>q.audit);
 const topicAgrees=reviewed.filter(q=>q.audit.originalTopic===q.audit.topic).length;
 const relevanceAgrees=reviewed.filter(q=>Boolean(q.audit.originalMatch)===q.audit.relevant).length;
 return {reviewed:reviewed.length,total:quotes.length,confirmed:reviewed.filter(q=>q.audit.relevant).length,
  topicAgrees,relevanceAgrees};
}
function auditList(board,b){
 const available=board.cards.map(c=>({key:c.key,name:c.name}));
 const chosen=available.some(c=>c.key===b.idea)?b.idea:'';
 const rows=board.cards.filter(c=>!chosen||c.key===chosen).flatMap(c=>c.issues.flatMap(i=>i.quotes.map(q=>({...q,idea:c.key,ideaName:c.name}))));
 const status=b.status||'all';
 if(!['all','pending','reviewed','corrected'].includes(status))throw problem(422,'Bộ lọc duyệt không hợp lệ.');
 const filtered=rows.filter(q=>status==='all'||(status==='pending'?!q.audit:status==='reviewed'?q.audit:
  q.audit&&(q.audit.topic!==q.audit.originalTopic||q.audit.relevant!==Boolean(q.audit.originalMatch))));
 filtered.sort((a,b)=>Number(!!a.audit)-Number(!!b.audit)||String(b.at).localeCompare(a.at)||a.idea.localeCompare(b.idea)||a.ref.localeCompare(b.ref)||String(a.reviewId).localeCompare(String(b.reviewId)));
 const start=Number(b.offset||0);if(!Number.isSafeInteger(start)||start<0)throw problem(422,'Vị trí trang không hợp lệ.');
 const offset=Math.min(start,Math.max(0,Math.floor((filtered.length-1)/20)*20));
 return {day:board.day,country:board.country,ideas:available,idea:chosen,status,metrics:auditMeasures(rows),offset,
  total:filtered.length,items:filtered.slice(offset,offset+20),topics:auditTopics};
}
async function auditSave(db,scope,b){
 const date=sourceDate(b.day);
 if(!date)throw problem(422,'Thiếu ngày bằng chứng.');
 const topic=required(b.topic,80,'chủ đề'),reason=required(b.reason,500,'lý do duyệt'),reviewer=required(b.reviewer,100,'người duyệt');
 const revision=b.revision;
 if(typeof b.relevant!=='boolean'||!auditTopics.includes(topic)||!Number.isSafeInteger(revision)||revision<0)throw problem(422,'Kiểm tra nhãn, mức liên quan và phiên bản đang duyệt.');
 const board=await validationBoard(db,scope.country,date);
 const q=board.cards.find(c=>c.key===b.idea)?.issues.flatMap(i=>i.quotes).find(q=>q.ref===b.ref&&String(q.reviewId)===b.reviewId&&q.scan===b.scan);
 if(!q||board.day!==date)throw problem(409,'Mẫu nguồn đã thay đổi. Tải lại để duyệt đúng nhận xét.');
 const sourceKey=auditKey(q.ref,q.reviewId,b.idea,q.stars,q.text),id=await hash(JSON.stringify([scope.country,sourceKey]));
 const [store,appId]=q.ref.split('|');
 const row=await sql(db,`INSERT INTO review_audit_decisions(evidence_key,revision,country,store,app_id,review_id,idea_key,scan_id,evidence_day,
  source_text,source_stars,stored_topic,model_topic,model_match,topic,relevant,reason,reviewer,decided_at)
  SELECT ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,? WHERE COALESCE((SELECT MAX(revision) FROM review_audit_decisions WHERE evidence_key=?),0)=?
  ON CONFLICT(evidence_key,revision) DO NOTHING RETURNING revision`,
  id,revision+1,scope.country,store,appId,String(q.reviewId),b.idea,q.scan,date,q.text,q.stars,q.storedTopic,q.audit?.originalTopic??q.modelTopic,
  q.audit?q.audit.originalMatch:q.match,topic,Number(b.relevant),reason,reviewer,now(),id,revision).first();
 if(row)return {revision:row.revision};
 const latest=await sql(db,'SELECT revision,topic,relevant,reason,reviewer FROM review_audit_decisions WHERE evidence_key=? ORDER BY revision DESC LIMIT 1',id).first();
 if(latest?.revision===revision+1&&latest.topic===topic&&latest.relevant===Number(b.relevant)&&latest.reason===reason&&latest.reviewer===reviewer)return {revision:latest.revision};
 throw problem(409,'Một người khác đã duyệt lại mẫu này. Tải lại trước khi sửa.');
}
async function auditArchive(db,country,b){
 const args=b.idea?[country,b.idea]:[country],where='country=?'+(b.idea?' AND idea_key=?':'');
 const offset=Number(b.archiveOffset||0);
 if(!Number.isSafeInteger(offset)||offset<0)throw problem(422,'Vị trí lịch sử không hợp lệ.');
 const [metrics,rows]=await Promise.all([
  sql(db,`WITH ranked AS (SELECT *,row_number() OVER(PARTITION BY evidence_key ORDER BY revision DESC) AS n
    FROM review_audit_decisions WHERE ${where})
    SELECT count(*) AS reviewed,coalesce(sum(model_topic=topic),0) AS topicAgrees,
    coalesce(sum((model_match IS NOT NULL)=relevant),0) AS relevanceAgrees FROM ranked WHERE n=1`,...args).first(),
  list(db,'SELECT idea_key,store,app_id,review_id,revision,topic,relevant,reason,reviewer,decided_at,source_text,source_stars,stored_topic,model_topic,model_match,scan_id,evidence_day FROM review_audit_decisions WHERE '+where+
    ' ORDER BY decided_at DESC,evidence_key,revision DESC LIMIT 21 OFFSET ?',...args,offset)
 ]);
 return {metrics,offset,more:rows.length>20,rows:rows.slice(0,20)};
}
async function auditApi(db,scope,path,b,reading){
 if(path==='/review-audit'&&reading){
  const board=await validationBoard(db,scope.country,sourceDate(b.day)),page=auditList(board,b);
  return {...page,archive:await auditArchive(db,scope.country,{...b,idea:b.idea||''})};
 }
 if(path==='/review-audit-save'&&!reading)return auditSave(db,scope,b);
 throw problem(405,'Phương thức duyệt nhận xét không phù hợp.');
}
