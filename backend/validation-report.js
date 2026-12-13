const validationEscape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function validationPrint(board,cards){
 const h=validationEscape;
 const section=c=>{
  const sorted=c.issues.flatMap(i=>i.quotes).sort((a,b)=>Number(b.aligned)-Number(a.aligned)||a.stars-b.stars||b.at.localeCompare(a.at));
  const chosen=[],refs=new Set();
  for(const q of sorted){if(refs.has(q.ref))continue;refs.add(q.ref);chosen.push(q);if(chosen.length===2)break;}
  const evidence=chosen.map(q=>`<blockquote>“${h(q.text.slice(0,180))}${q.text.length>180?'…':''}”<br><small>${h(q.title)} · ${q.stars} sao · ${h(q.at.slice(0,10))}${q.audit?' · R&D duyệt '+h(q.audit.at.slice(0,10))+' · '+(q.audit.relevant?'liên quan':'không liên quan'):''} · <a href="${h(q.url)}">Nhận xét ${h(q.reviewId)}</a></small></blockquote>`).join('');
  const apps=c.apps.slice(0,3).map(a=>`<li><a href="${h(a.url)}">${h(a.title)}</a> · ${h(storeNames[a.store])} · ${h(collections[a.collection][0])} / ${h(categoryMap[a.category][0])} #${a.best} · ${h(a.trend.current?.price||'chưa rõ giá')}</li>`).join('');
  return `<article><header>TAKI APP INTELLIGENCE · ${h(board.country)} · ${h(board.day)}</header><h1>${h(c.name)}</h1><p>${h(c.audience)}. ${h(c.promise)}</p>
  <div class="scores"><div><b>${c.marketScore}/100</b><br>Thị trường</div><div><b>${c.evidenceScore}/100</b><br>Bằng chứng cho MVP</div></div>
  <h2>Người dùng phản ánh gì?</h2><p>${c.sample} nhận xét trong mẫu, ${c.low} phản ánh 1–2 sao. ${c.aligned} phản ánh liên quan đến tác vụ. Đội R&D đã duyệt ${c.auditMetrics.reviewed} mẫu và xác nhận ${c.auditMetrics.confirmed} mẫu liên quan. ${c.publishers} tên nhà phát hành sau chuẩn hóa.</p>${evidence||'<p>Chưa có trích dẫn điểm thấp đủ điều kiện.</p>'}
  <h2>Tín hiệu thương mại</h2><ul>${apps}</ul><h2>Phần còn thiếu</h2><ul>${c.gaps.map(g=>'<li>'+h(g)+'</li>').join('')}</ul>
  ${validationTrialText(c)?'<h2>Kết quả thử MVP</h2><p>'+h(validationTrialText(c))+'</p>':''}<h2>Phép thử tuần này</h2><p>${h(c.action)} ${h(c.price)}</p><footer>Chủ đề và cụm từ khớp cần được kiểm tra trong ngữ cảnh của nhận xét gốc.</footer></article>`;
 };
 return `<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Phiếu quyết định TAKI · ${h(board.day)}</title><style>
 *{box-sizing:border-box}body{font:16px/1.45 system-ui,sans-serif;color:#162c44;background:#eaf0f5;margin:0}article{max-width:780px;margin:24px auto;background:white;padding:32px 38px}header,small,footer{font-size:.8em;color:#425b70}header{font-weight:bold;letter-spacing:.08em}h1{margin:9px 0;font-size:2em}h2{font-size:1.12em;margin:16px 0 5px}p,ul{margin:5px 0}.scores{display:flex;gap:2em;background:#edf4fa;padding:12px;margin-top:12px}.scores b{color:#14549b;font-size:1.4em}blockquote{border-left:3px solid #5a86b6;margin:8px 0;padding-left:12px}footer{margin-top:15px}a{color:#185187;overflow-wrap:anywhere}
 @page{size:A4;margin:14mm}@media print{body{font-size:11pt;background:white}article{max-width:none;margin:0;padding:0;break-after:page}article:last-child{break-after:auto}.scores{border:1px solid #ccc}h1{font-size:20pt}h2{margin-top:9px}blockquote{font-size:10pt}a{color:inherit}}
 </style>${cards.map(section).join('')}</html>`;
}
