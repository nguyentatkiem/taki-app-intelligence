const auditSelection={idea:'',status:'all',offset:0,archiveOffset:0};
function auditParams(){
 const hash=new URLSearchParams(location.hash.slice(1));
 return {...auditSelection,idea:hash.has('n')?hash.get('n'):auditSelection.idea};
}
function auditHeader(){
 return '<div class="liveHead"><div><h1>Duyệt nhận xét</h1><span class="statusMsg">Đối chiếu câu gốc với vấn đề người dùng gặp</span></div>'+
 '<div class="filters">'+select('country','Thị trường',Object.entries(countryNames),state.country)+'</div></div>';
}
const auditPercent=(n,total)=>total?Math.round(n*100/total)+'% ('+n+'/'+total+')':'Chưa có mẫu duyệt';
const auditAction=(text,act,arg='',cls='')=>button(text,'audit-'+act,arg,cls);
function auditView(){
 const b=detail.reviewaudit;if(!b)return msg('Đang tải mẫu nhận xét.');
 const m=b.metrics;
 const controls='<div class="toolbar">'+select('audit-idea','Ý tưởng',[['','Tất cả ý tưởng'],...b.ideas.map(x=>[x.key,x.name])],b.idea)+
  select('audit-status','Trạng thái duyệt',[['all','Tất cả'],['pending','Chờ duyệt'],['reviewed','Đã duyệt'],['corrected','Có sửa dự đoán']],b.status)+'</div>';
 const stats=panel('Đánh giá trên mẫu đã duyệt',controls+'<p>Mốc nguồn '+dayText(b.day)+' · '+m.reviewed+'/'+m.total+' phản ánh 1–2 sao đã duyệt cho phạm vi đang chọn.</p>'+
  table(['Chỉ số','Kết quả'],[
   ['Chủ đề máy gợi ý trùng với người duyệt',auditPercent(m.topicAgrees,m.reviewed)],
   ['Dự đoán liên quan đến tác vụ trùng với người duyệt',auditPercent(m.relevanceAgrees,m.reviewed)],
   ['Mẫu được xác nhận liên quan',number(m.confirmed)]
  ])+'<small>Mẫu do đội R&D chọn. Tỷ lệ căn cứ trên nhãn máy tại lần duyệt đầu tiên và quyết định mới nhất cho cùng nội dung.</small>');
 const rows=b.items.map((q,i)=>{
  const decision=q.audit?'<b>'+esc(q.audit.topic)+'</b> · '+(q.audit.relevant?'Liên quan':'Không liên quan')+'<br>'+esc(q.audit.reason)+'<br><small>'+esc(q.audit.reviewer)+' · '+localized(q.audit.at)+' · lần '+q.audit.revision+'</small>':'Chờ duyệt';
  const source='<a href="'+esc(q.url)+'" target="_blank" rel="noopener noreferrer">'+esc(q.title)+'</a> · '+q.stars+' sao · '+dayText(q.at.slice(0,10));
  return [esc(q.ideaName),'<p>'+esc(q.text)+'</p>'+source,esc(q.modelTopic)+'<br>'+ (q.match?'Khớp “'+esc(q.match)+'”':'Chưa thấy cụm từ của tác vụ'),decision,auditAction(q.audit?'Duyệt lại':'Duyệt','edit',String(i),'soft')];
 });
 const paging=(b.offset?auditAction('Trang trước','prev'):'')+(b.offset+20<b.total?auditAction('Trang sau','next'):'');
 const history=b.archive,archiveControls=(history.offset?auditAction('Lượt duyệt trước','archive-prev'):'')+(history.more?auditAction('Lượt duyệt sau','archive-next'):'');
 const archive=panel('Lịch sử quyết định R&D','<p>Toàn bộ thời gian · '+history.metrics.reviewed+' mẫu riêng biệt đã duyệt. Tỷ lệ trùng nhãn chủ đề '+auditPercent(history.metrics.topicAgrees,history.metrics.reviewed)+' · trùng mức liên quan '+auditPercent(history.metrics.relevanceAgrees,history.metrics.reviewed)+'.</p>'+
  table(['Lần duyệt','Mẫu nguồn đã ẩn thông tin liên hệ','Dự đoán ở lần duyệt đầu','Kết luận'],history.rows.map(r=>[
   localized(r.decided_at)+' · '+esc(r.reviewer)+' · lần '+r.revision,
   esc(r.source_text)+'<br><small>'+esc(r.idea_key)+' · '+esc(storeNames[r.store])+' · '+esc(r.app_id)+' · '+r.source_stars+' sao · '+dayText(r.evidence_day)+' · '+esc(r.scan_id)+'</small>',
   esc(r.model_topic)+' · '+(r.model_match?'Khớp '+esc(r.model_match):'Chưa khớp'),
   esc(r.topic)+' · '+(r.relevant?'Liên quan':'Không liên quan')+'<br>'+esc(r.reason)
  ]))+archiveControls);
 return stats+panel('Nhận xét trong phạm vi · '+b.total,table(['Ý tưởng','Nguồn và nguyên văn đã ẩn thông tin liên hệ','Máy gợi ý','R&D kết luận',''],rows)+paging)+archive;
}
document.addEventListener('change',e=>{
 const key=e.target.dataset.field;
 if(key==='audit-idea'){
  auditSelection.idea=e.target.value;auditSelection.offset=0;auditSelection.archiveOffset=0;
  const p=new URLSearchParams(location.hash.slice(1));p.delete('n');history.replaceState(null,'','#'+p.toString());load();
 }else if(key==='audit-status'){auditSelection.status=e.target.value;auditSelection.offset=0;load();}
});
let editingAudit=null;
function auditEdit(q,b){
 editingAudit={row:q,day:b.day,country:b.country};
 const d=q.audit,options=(items,v)=>'<option value="" disabled '+(!v?'selected':'')+'>Chọn kết quả</option>'+items.map(([key,label])=>'<option value="'+esc(key)+'" '+(key===v?'selected':'')+'>'+esc(label)+'</option>').join('');
 dialogForm('Duyệt phản ánh cho '+q.ideaName,'<blockquote>'+esc(q.text)+'</blockquote><p>'+esc(q.title)+' · '+q.stars+' sao · Nhãn trong mẫu nguồn: '+esc(q.storedTopic||'Chưa có')+' · Máy hiện đề xuất: '+esc(q.modelTopic)+'</p>'+
 '<label>Chủ đề đã kiểm tra<select required name="topic">'+options(b.topics.map(t=>[t,t]),d?.topic)+'</select></label>'+
 '<label>Nhận xét có nêu vấn đề liên quan đến tác vụ của ý tưởng này?<select required name="relevant">'+options([['yes','Có liên quan'],['no','Không liên quan']],d?(d.relevant?'yes':'no'):'')+'</select></label>'+
 field('Lý do dựa trên câu gốc','reason',d?.reason||'','textarea',500)+field('Tên người duyệt','reviewer',d?.reviewer||'','text',100),'reviewAuditForm');
}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-act]');if(!t)return;
 const {act,arg}=t.dataset;
 if(act==='audit-open'){
  const b=detail.validation;if(!b)return;
  Object.assign(auditSelection,{idea:arg,status:'all',offset:0,archiveOffset:0});
  history.pushState(null,'','#'+new URLSearchParams({p:'reviewaudit',c:b.country,d:b.day,n:arg}));load();return;
 }
 const b=detail.reviewaudit;if(!b)return;
 if(act==='audit-archive-prev'||act==='audit-archive-next'){auditSelection.archiveOffset=Math.max(0,b.archive.offset+(act==='audit-archive-next'?20:-20));load();return;}
 if(act==='audit-edit'&&b.items[Number(arg)])auditEdit(b.items[Number(arg)],b);
 if(act==='audit-prev'||act==='audit-next'){auditSelection.offset=Math.max(0,b.offset+(act==='audit-next'?20:-20));load();}
});
document.addEventListener('submit',async e=>{
 if(e.target.id!=='reviewAuditForm'||!editingAudit)return;
 e.preventDefault();
 const f=new FormData(e.target),{row:q,day,country}=editingAudit;
 await mutate(()=>call('review-audit-save',{day,country,idea:q.idea,ref:q.ref,reviewId:String(q.reviewId),scan:q.scan,revision:q.audit?.revision||0,
  topic:f.get('topic'),reason:f.get('reason'),reviewer:f.get('reviewer'),relevant:f.get('relevant')==='yes'},true),
  ()=>{$('#dialog').close();editingAudit=null;toast('Đã lưu quyết định duyệt và cập nhật phiếu ý tưởng.');});
});
