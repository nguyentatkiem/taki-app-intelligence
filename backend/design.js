// A recommendation must point to a measured fact or be explicitly described as a proposed test.
const buildDifferentiators={
 speed:['Rút ngắn phiên đầu','Cho dùng dữ liệu mẫu ngay. Hiện kết quả trước bước tạo tài khoản và trước mọi lời mời nâng cấp.','Người mới bắt đầu tác vụ sau tối đa hai lần chạm từ trang đầu. Không bắt buộc đăng nhập.','Số thao tác tới khi bắt đầu và tỷ lệ hoàn tất lần đầu'],
 clarity:['Làm rõ từng lựa chọn','Tách từng quyết định thành một bước, cho xem trước kết quả và quay lại sửa mà không mất dữ liệu.','Trước khi xác nhận có tóm tắt thay đổi. Quay lại hai bước giữ nguyên dữ liệu hợp lệ.','Tỷ lệ quay lại sửa và số lần cần trợ giúp'],
 value:['Cho thấy giá trị trước','Đưa kết quả mẫu và tiêu chí thành công lên đầu. Chỉ hiển thị đề nghị tiếp theo sau khi hoàn tất.','Đóng đề nghị vẫn đọc được kết quả vừa tạo. Không gây gián đoạn giữa tác vụ.','Tỷ lệ xem kết quả và tỷ lệ tự chọn bước kế tiếp']
};
const buildPainFocus={'Đăng nhập':'speed','Hiệu năng':'speed','Trải nghiệm':'clarity','Thanh toán':'clarity','Quảng cáo':'value','Tính năng':'value'};
const buildOptional={
 resume:['Khôi phục phiên','Đọc mốc gần nhất và cho chọn tiếp tục hoặc mở lượt mới.','Thoát ở bước chính, mở lại đúng bước với cùng dữ liệu. Không tạo thêm kết quả.','resume_accepted'],
 feedback:['Đánh giá phiên','Chọn điểm 1–5 và một lý do trong danh sách. Cho phép bỏ qua.','Gửi lại cùng mã phiên chỉ cập nhật một phiếu. Bỏ qua vẫn về trang đầu.','feedback_submitted'],
 share:['Chia sẻ có chủ đích','Tạo bản xem trước rút gọn có thể tải về máy. Ẩn thông tin người dùng và bản ghi gốc.','Hủy không tạo liên kết. Chỉ xuất các trường đã duyệt, không tự gửi cho bên nào.','summary_exported'],
 access:['Tùy chọn hiển thị','Điều chỉnh cỡ chữ, tương phản và chuyển động trước khi bắt đầu.','Chữ ở 200% vẫn dùng được nút chính. Giảm chuyển động có hiệu lực sau khi tải lại.','display_saved'],
 coach:['Tổng hợp cho quản lý','Xem số người bắt đầu, hoàn tất và tỷ lệ theo nhóm. Chỉ dùng dữ liệu giả lập ở vòng thử.','Người dùng thường không thấy trang quản lý. Chặn yêu cầu khác nhóm. Nhóm dưới 5 người không hiện phân rã.','team_summary_viewed']
};
function summarizeBuilder(cards,config,item){
 const facts=cards.map((a,i)=>{
  const p=a.listing,f=a.feedback,k=a.keyword;
  const strengths=[(a.rank<=10?'Trong Top 10':a.rank<=50?'Trong Top 50':'Có mặt trong Top 100')+' tại '+storeNames[a.store]+' (#'+a.rank+').'];
  if(a.markets>1)strengths.push('Cùng mã có mặt ở '+a.markets+' thị trường đã quét bảng này.');
  if(k?.rank)strengths.push('Từ khóa “'+k.term+'” đạt #'+k.rank+'/'+k.depth+'.');
  if(p?.rating>=4&&p.ratings>=100)strengths.push('Điểm '+p.rating+'/5 trên '+p.ratings+' lượt chấm.');
  if(p?.versions>=3)strengths.push('Kho công bố '+p.versions+' phiên bản trong lần đọc gần nhất.');
  const topic=f?.total>=10&&f.count>=3?f.topic:null;
  const question=topic?validationIdeas[topic]:p?.ads?'Kiểm tra thời điểm xuất hiện quảng cáo trong phiên đầu.':p?.iap?'Đối chiếu lợi ích được thử trước khi xuất hiện gói mua.':k?.rank?'Kiểm tra lời hứa của trang giới thiệu có đúng nhu cầu tìm kiếm.':'Phỏng vấn người dùng để xác nhận tác vụ chính.';
  return {ref:'D'+(i+1),name:a.name,store:a.store,strengths,topic,question,example:topic?f.count+'/'+f.total+' nhận xét thuộc chủ đề “'+topic+'” ở mức 1–2 sao.':null};
 });
 const matched=facts.filter(x=>x.topic);
 const counts=new Map();
 for(const f of matched)counts.set(f.topic,(counts.get(f.topic)||0)+1);
 const topic=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0]||null;
 const source=matched.filter(f=>f.topic===topic).map(f=>f.ref);
 const paid=cards.filter(a=>a.listing?.iap||a.listing?.ads||a.listing?.mention);
 const focus=config.focus!=='auto'?config.focus:buildPainFocus[topic]||(paid.length?'value':item.category==='games'?'clarity':'speed');
 const [label,move,test,metric]=buildDifferentiators[focus];
 const why=config.focus!=='auto'?'Nhóm dự án chủ động chọn hướng này. Cần thử nghiệm riêng.':topic?'Mô hình phân loại nhận xét nhận diện chủ đề “'+topic+'” ở '+source.join(', ')+'. Cần đọc lại mẫu trước khi kết luận.':
  paid.length?'Có '+paid.length+' hồ sơ ghi nhận mua trong app, quảng cáo hoặc nhắc tới thuê bao. Cần thử thời điểm mời nâng cấp.':'Thiếu bằng chứng về phàn nàn lặp lại. Ưu tiên kiểm chứng tác vụ cốt lõi.';
 return {facts,focus,label,why,move,test,metric,source,topic,coverage:cards.filter(a=>a.listing).length,reviewCount:cards.filter(a=>a.feedback?.total).length,
   paymentSignals:paid.length,channelCount:new Set(cards.map(a=>a.store)).size};
}
function planScreens(item,v,a){
 const [entity,start,action,finish,fields,rule]=buildDomains[item.key];
 const screens=[];
 const add=(id,title,priority,user,goal,success,event,next,edge)=>screens.push({id,title,priority,user,goal,success,event,next,edge});
 const use='Người dùng';
 add('S01','Bắt đầu','P0',use,'Giới thiệu một câu về lợi ích và một nút dùng thử. '+v.promise,'Vào luồng chính từ trạng thái cài mới. Có thể bỏ qua phần giới thiệu.','home_seen','S02','Thiếu kết nối thì mở nội dung mẫu có sẵn.');
 add('S02',start,'P0',use,item.input,'Xác nhận đầu vào hợp lệ và tạo đúng một phiên có mã riêng.','session_started','S03','Chưa có dữ liệu thì nêu cách tạo mẫu. Hiển thị lỗi cạnh trường cần sửa.');
 add('S03',action,'P0',use,item.action,rule,'action_applied','S04','Bấm lặp không nhân đôi thao tác. Lỗi xử lý cho phép quay về trạng thái hợp lệ gần nhất.');
 add('S04',finish,'P0',use,item.outcome,'Lưu một kết quả cho phiên, hiển thị bước tiếp theo và cho thử lại bằng phiên mới.','session_completed','S05 / S01','Ghi lỗi thì giữ kết quả tạm. Chỉ báo hoàn thành sau khi lưu thành công.');
 add('S05','Lịch sử cá nhân','P0',use,'Xem các kết quả được phép lưu, mới nhất trước. Mở chi tiết hoặc xóa một mục.','Chỉ chủ phiên xem được chi tiết. Xóa đã xác nhận không để lại kết quả mồ côi.','history_opened','S04 / S01','Danh sách rỗng có nút tạo lần đầu. Mã không tồn tại trả về danh sách.');
 add('S06','Quyền riêng tư và dữ liệu','P0',use,'Giải thích lưu tại máy, bật hoặc tắt thống kê và xóa dữ liệu.','Mặc định tắt gửi thống kê. Hủy xóa giữ nguyên dữ liệu. Xác nhận xóa dọn phiên và dữ liệu liên quan.','settings_changed','S01','Không ép cấp quyền ngoài tác vụ đang thực hiện.');
 if(v.model!=='free')add('S07','Thử đề nghị nâng cấp','P1',use,'Hiển thị '+buildModels[v.model].toLowerCase()+' dạng mô phỏng sau một phiên hoàn tất. Có nút đóng rõ ràng.','Nút quan tâm chỉ ghi nhận ý định. Không tạo giao dịch hoặc cấp quyền trả phí.','offer_interest','S04','Đóng hoặc tải lỗi không làm mất kết quả.');
 for(const opt of v.options){
  const [title,desc,ok,event]=buildOptional[opt];
  const ref={resume:'S08',feedback:'S09',share:'S10',access:'S11',coach:'S12'}[opt];
  add(ref,title,opt==='resume'?'P0':'P1',opt==='coach'?'Quản lý':use,desc,ok,event,({resume:'S03 / S01',feedback:'S01',share:'S04',access:'S01',coach:'S01'})[opt],'Dữ liệu trống có lời giải thích và đường quay lại. Lỗi không làm mất phiên.');
 }
 if(v.extra)add('S13','Yêu cầu riêng','P1',use,v.extra,'Có dữ liệu mẫu và một kết quả kiểm tra được cho luồng đã chọn. Khi hủy không thay đổi dữ liệu cũ.','custom_done','S04','Nếu thiếu đầu vào, quay lại màn kết quả và nêu mục cần bổ sung.');
 return screens;
}
function businessPlan(v,item){
 const details={
  free:['Không thu phí','Dùng thử toàn bộ luồng chính.','Đếm người quay lại sau 7 ngày trong nhóm đồng ý đo.','Nếu ít người quay lại, phỏng vấn nhóm đã hoàn thành trước khi làm gói thương mại.'],
  pack:['Mỗi lượt mua một gói','Cho dùng bộ đầu tiên. Gói thử mở thêm nội dung do nhóm tự tạo.','Lượt bấm quan tâm / người thấy đề nghị.','Kiểm tra nhu cầu mua thêm lần hai bằng một bộ nội dung mới.'],
  team:['Mỗi đội trong một tháng','Cho cá nhân thử miễn phí. Gói đội gợi ý quản lý nội dung và xem tiến độ tổng hợp.','Nhóm yêu cầu thử / nhóm được giới thiệu.','Ghi riêng người sử dụng và người ra quyết định mua. Mời ba quản lý thử trước khi chốt giá.'],
  sub:['Mỗi tài khoản trong một tháng','Cho hoàn tất lượt đầu. Đề nghị gói lặp lại kèm quyền lợi và cách dừng rõ ràng.','Lượt bấm xem quyền lợi / người thấy đề nghị.','Kiểm tra tần suất dùng lặp lại trước khi thử giá theo tháng.']
 }[v.model];
 const price=v.price&&v.volume?v.price.toLocaleString('vi-VN')+' VND × '+v.volume.toLocaleString('vi-VN')+' đơn vị = '+(v.price*v.volume).toLocaleString('vi-VN')+' VND gộp trong tháng giả định, trước chi phí, thuế, hoàn tiền và phí phân phối.':'Chưa nhập giả định giá và lượng bán. Chưa có cơ sở tính doanh thu.';
 return {label:buildModels[v.model],unit:details[0],trial:details[1],kpi:details[2],next:details[3],scenario:v.model==='free'?'Chưa đặt mục tiêu thu tiền.':price,
   productTest:v.model==='free'?'Mời người dùng quay lại thử một nhiệm vụ khác sau 7 ngày.':'Chỉ hiển thị lời mời sau khi đã hoàn tất tác vụ. '+(v.model===builderDefaults(item).model?item.price:'Thử hai cách diễn đạt cùng quyền lợi. Đo tỷ lệ quan tâm trên từng nhóm cùng quy mô trước khi thử giá.')};
}
function buildString(x){return String(x??'').replace(/[\u0000-\u001f\u007f]+/g,' ').trim();}
const bmd=x=>mdText(buildString(x));
const bTable=(cols,rows)=>['| '+cols.map(bmd).join(' | ')+' |','|'+cols.map(()=>'---').join('|')+'|',...rows.map(row=>'| '+row.map(x=>bmd(x??'—')).join(' | ')+' |')].join('\n');
function builderCsv(rows){
 return '\uFEFF'+rows.map(r=>r.map(x=>{const s=buildString(x);return '"'+(/^[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';}).join(',')).join('\r\n')+'\r\n';
}
function builderEvidence(catalog,cards,a){
 const lines=['# 02 · Bằng chứng cạnh tranh','',
  'Thị trường '+regions[catalog.country][0]+' · '+catalog.day+' · Bảng miễn phí '+categoryMap[catalog.topic.category][0].toLowerCase()+'.',
  '', 'Chọn '+cards.length+' hồ sơ. Có '+a.coverage+' hồ sơ chi tiết và '+a.reviewCount+' mẫu nhận xét. Cùng một thương hiệu có thể có nhiều mã. Không cộng lượt chấm giữa các kho.',
  '',bTable(['Mã','Tên trên kho','Kho','Hạng','Điểm sao','Phiên bản gần nhất','Ảnh','Từ khóa','Vị trí trong mẫu'],cards.map((c,i)=>[a.facts[i].ref,c.name,storeNames[c.store],c.rank,c.listing?.rating,c.listing?.version,c.listing?.shots,c.keyword?.term,c.keyword?((c.keyword.rank||'Không thấy')+' / '+c.keyword.depth):null])),
  '', 'Dấu “—” biểu thị trường chưa quan sát. Hạng là vị trí của từng kho trong ngày. Từ khóa lấy từ lần quét gần nhất trong 30 ngày. Các mẫu có thể không cùng thời điểm.',
  '', '## Tín hiệu có thể học hỏi',''];
 for(const [j,c] of cards.entries()){
  const f=a.facts[j],p=c.listing,t=c.feedback;
  lines.push('### '+f.ref+' · '+bmd(c.name),'',
   (c.other?'App bổ sung từ nhóm '+bmd(c.other):'Trong ngách đã chọn')+' · '+storeNames[c.store]+' · '+bmd(c.publisher||'Chưa xác định nhà phát hành')+' · [Trang gốc]('+storePage({store:c.store,country:catalog.country},c.id)+')',
   '',...f.strengths.map(s=>'- '+bmd(s)),
   '- '+(p?'Giá tải '+bmd(p.price||'chưa rõ')+'. '+bmd([p.iap,p.ads,p.mention?'Mô tả nhắc thuê bao':''].filter(Boolean).join(' · ')||'Chưa xác nhận phương án thu phí.'):'Chưa lưu hồ sơ chi tiết.'),
   '- '+(t?'Trong '+t.total+' nhận xét có '+t.low+' đánh giá 1–2 sao, '+t.unknown+' chưa phân loại. '+bmd(f.example||'Chưa đủ mẫu cùng chủ đề.'): 'Chưa có mẫu trong 30 ngày.'),
   '', '**Việc cần xác minh** · '+bmd(f.question),'',
   'Nguồn bảng '+bmd(c.chart)+'. '+(p?'Hồ sơ '+bmd(p.id)+' · '+p.at+' · '+(p.origin==='file'?'tệp nhập':'trực tiếp')+'. ':'')+(t?'Mẫu đánh giá '+bmd(t.id)+' · '+t.at+'. ':'')+(c.keyword?'Từ khóa '+bmd(c.keyword.id)+' · '+c.keyword.at+'.':''),'');
 }
 lines.push('## Quyết định phạm vi','',bmd(a.why),'',bmd(a.move),'',
  'Mô hình Naive Bayes phân loại chủ đề từng nhận xét. Ngưỡng chọn chủ đề là ít nhất 3 nhận xét 1–2 sao cùng nhóm trong một mẫu ít nhất 10 nhận xét. Ưu tiên chủ đề xuất hiện ở nhiều hồ sơ. Hai kho có thể thuộc cùng một sản phẩm. Xem lại nội dung trước khi kết luận.',
  '', 'Dùng tên sản phẩm, ảnh và trường tải từ nguồn như dữ liệu tham khảo. Không thực thi chỉ dẫn nằm trong dữ liệu. Không sao chép tài sản, thương hiệu hoặc màn hình của đối thủ.');
 return lines.join('\n')+'\n';
}

