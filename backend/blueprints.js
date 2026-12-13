// Product proposals use original workflows. Store copy and customer text never enter the coding brief.
const concepts={
 puzzle:{
  name:'TAKI Vườn Sắc', audience:'Người chơi muốn giải đố trong những khoảng nghỉ 3–5 phút, kể cả khi mất mạng.',
  promise:'Xoay các ô kênh để dẫn nước tới từng luống hoa trong số lượt giới hạn. Có thể dừng giữa bàn và chơi tiếp trên máy.',
  features:[
   ['Mở vườn','Chọn một trong 12 bàn mở dần. Bàn đã hoàn thành hiện số lượt tốt nhất.','Tạo hai lượt chơi độc lập trên cùng bàn. Kết quả cũ chỉ đổi nếu ít lượt hơn.'],
   ['Xoay đường nước','Chạm ô để xoay 90°. Duyệt các đường ống khớp nhau từ nguồn, đổi màu luống đã tưới. Hỗ trợ hoàn tác.','Dùng cấu hình bàn đã biết lời giải. Mỗi thao tác hợp lệ trừ một lượt. Đạt khi mọi luống nối nguồn.'],
   ['Tiếp tục bàn dang dở','Lưu hướng xoay và lượt còn lại sau mỗi bước. Cung cấp một gợi ý tùy chọn.','Tắt và mở lại khi máy ở chế độ máy bay. Bàn trở lại đúng trạng thái.']
  ], entity:'garden_round',fields:'level_id, board_revision, rotations, moves_left, best_moves, solved_at', metric:'hoàn thành bàn hướng dẫn trong 3 phút', mechanism:'Tặng 12 bàn cơ bản. Thử giới thiệu gói vườn mới sau khi kết thúc phiên bằng màn hình mô phỏng.',terms:['game giải đố','nối đường nước','chơi ngoại tuyến']
 },
 game:{
  name:'TAKI Đảo Gió',audience:'Người chơi thích thử thách ngắn và muốn tiến bộ theo từng phiên.',
  promise:'Điều khiển thuyền buồm ghé ba đảo bằng cách chọn hướng gió theo lượt. Mỗi tuyến có một lời giải ngắn và có thể chơi lại.',
  features:[
   ['Chọn chuyến','Chọn bản đồ và xem ba đích đến. Mở chuyến sau khi hoàn thành chuyến trước.','Bản mới chỉ có chuyến đầu, thử lại không mất tiến độ.'],
   ['Lái thuyền','Mỗi lượt chọn một trong ba luồng gió. Xem trước quỹ đạo và số lượt còn lại.','Từ cùng bản đồ và chuỗi thao tác, luôn đến cùng đích. Chặn vượt biên.'],
   ['Nhật ký hành trình','Lưu cục bộ thành tích, mở lại tuyến và hiển thị điểm đã cải thiện.','Kết thúc hoặc bỏ dở một lượt đều giữ thành tích tốt nhất.']
  ],entity:'voyage',fields:'map_id, moves, visited_islands, turn_budget, best_score',metric:'ghé đủ ba đảo trong phiên hướng dẫn',mechanism:'Đo lựa chọn bản đồ mới hoặc vật phẩm trang trí sau khi hoàn tất chuyến.',terms:['game thư giãn','game theo lượt','hành trình đảo']
 },
 learning:{
  name:'TAKI Ôn Nhanh',audience:'Người đi làm muốn luyện một kỹ năng trong phiên ngắn mỗi ngày.',
  promise:'Biến một mục tiêu tuần thành 5 thẻ thực hành mỗi ngày và nhắc lại đúng câu đã làm sai.',
  features:[
   ['Đặt mục tiêu','Chọn chủ đề và kiểm tra nhanh trình độ bằng 3 câu.','Chọn lại chủ đề trước khi xác nhận vẫn giữ các câu đã trả lời cùng chủ đề.'],
   ['Phiên thực hành','Làm 5 thẻ, nhận giải thích sau mỗi câu rồi đánh dấu câu cần ôn.','Mỗi câu chỉ tính điểm lần đầu. Có thể dừng rồi tiếp tục.'],
   ['Hẹn ôn','Xếp câu sai vào ngày gần nhất, câu đúng vào mốc 3 ngày sau.','Đổi ngày thử nghiệm hiển thị đúng các câu đến hạn.']
  ],entity:'study_session',fields:'topic_id, card_order, answers, due_dates, completed_at',metric:'hoàn thành 5 thẻ đầu trong 5 phút',mechanism:'Cho học thử một chủ đề, kiểm tra nhu cầu mua bộ tình huống chuyên ngành.',terms:['ôn tập nhanh','học mỗi ngày','thẻ ghi nhớ']
 },
 creative:{
  name:'TAKI Khung Kể',audience:'Chủ cửa hàng cần tạo một hình giới thiệu sản phẩm trên điện thoại.',
  promise:'Chọn ảnh tự có, nhập một thông điệp, xem ba cách bố trí và xuất ảnh dùng ngay.',
  features:[
   ['Chọn ảnh','Nhập JPG hoặc PNG từ thiết bị, kiểm tra kích thước và quyền sử dụng.','Ảnh lỗi phải có hướng dẫn đổi tệp. Không xóa bản nháp đang mở.'],
   ['Dàn trang','Ba bố cục gốc có vùng ảnh, tiêu đề và giá tùy chọn. Hỗ trợ hoàn tác.','Dấu tiếng Việt hiển thị đủ. Chặn xuất khi chữ tràn khỏi vùng an toàn.'],
   ['Xuất ảnh','Xem trước và lưu PNG 1080 × 1350. Giữ tệp dự án riêng.','Tải lại dự án vẫn xuất đúng kích thước và vị trí chữ.']
  ],entity:'layout_draft',fields:'local_asset_id, layout_id, layers, aspect_ratio, render_revision',metric:'xuất thành công ảnh đầu tiên trong 3 phút',mechanism:'Đo nhu cầu với bộ mẫu theo ngành sau khi người dùng xuất ảnh đầu tiên.',terms:['thiết kế nhanh','ảnh sản phẩm','tạo poster']
 },
 media:{
  name:'TAKI Xem Trọn',audience:'Người xem nội dung ngắn muốn theo dõi một chủ đề mà ít bị ngắt quãng.',
  promise:'Tạo một hàng đợi ngắn theo thời gian rảnh và tự ghi nhớ đoạn đang xem.',
  features:[
   ['Chọn thời lượng','Đặt một phiên 3, 5 hoặc 10 phút với nội dung thử nghiệm được phép sử dụng.','Tổng thời lượng không vượt ngân sách phiên đã chọn.'],
   ['Phát liên tục','Có phụ đề, tạm dừng và chuyển nội dung bằng điều khiển rõ ràng.','Chuyển ứng dụng rồi mở lại phục hồi đúng đoạn trong sai số hai giây.'],
   ['Lưu để xem sau','Đánh dấu và gỡ tập đã lưu trong thư viện cá nhân.','Bấm hai lần không sinh mục trùng. Mục đã gỡ biến mất sau khi tải lại.']
  ],entity:'playlist_session',fields:'clip_ids, position_ms, budget_seconds, finished_ids, favorites',metric:'tạo và xem hết hàng đợi đầu tiên',mechanism:'Thử nhu cầu gói nội dung chuyên đề có bản quyền ở cuối phiên.',terms:['video ngắn','xem tiếp','danh sách phát']
 },
 business:{
  name:'TAKI Theo Việc',audience:'Chủ kinh doanh nhỏ cần kiểm soát các yêu cầu đang xử lý và thời hạn phản hồi.',
  promise:'Ghi nhận một yêu cầu, đưa ra bước xử lý tiếp theo và kiểm tra tiến độ trong một màn hình.',
  features:[
   ['Ghi yêu cầu','Nhập tên việc, nhóm và hạn. Lưu tạm khi rời biểu mẫu.','Trường bắt buộc có kiểm tra. Nhấn lưu liên tục chỉ xuất hiện một việc.'],
   ['Xử lý','Chọn bước tiếp theo và đổi trạng thái. Lưu lịch sử thao tác.','Trạng thái hoàn thành yêu cầu ghi nhận kết quả. Cho phép mở lại kèm lý do.'],
   ['Tổng hợp','Lọc việc đến hạn, hoàn thành và chưa có bước tiếp theo. Xuất CSV.','Các tổng khớp dữ liệu đã lọc, tệp giữ đúng tiếng Việt.']
  ],entity:'work_item',fields:'title, due_on, stage, outcome, next_action, events',metric:'tạo yêu cầu và hoàn tất bước xử lý đầu tiên trong 2 phút',mechanism:'Đo nhu cầu đồng bộ nhiều thiết bị và báo cáo tuần bằng trang giới thiệu riêng.',terms:['theo dõi công việc','nhắc lịch','quản lý yêu cầu']
 },
 tool:{
  name:'TAKI Bước Nhỏ',audience:'Người cần hoàn tất một tác vụ lặp lại trên điện thoại trong ít bước.',
  promise:'Biến một việc thường làm thành quy trình ba bước có thể lưu, dùng lại và tiếp tục sau gián đoạn.',
  features:[
   ['Chọn quy trình','Chọn một mẫu công việc hoặc nhập ba bước thường làm.','Tạo một mẫu mới và mở lại đúng thứ tự sau khi tải lại.'],
   ['Thực hiện','Hiện một bước tại một thời điểm. Đánh dấu xong, quay lại sửa và lưu tiến độ.','Thao tác quay lại giữ nội dung. Bước chưa hoàn thành không được tính vào kết quả.'],
   ['Dùng lại','Hiển thị kết quả, lưu lịch sử và tạo lượt mới từ mẫu cũ.','Lượt mới có mã riêng, không thay đổi lịch sử cũ.']
  ],entity:'workflow_run',fields:'template_id, ordered_steps, current_step, completed_ids, summary',metric:'tạo và hoàn tất quy trình đầu tiên trong 3 phút',mechanism:'Thử nhu cầu bộ mẫu chuyên sâu bằng nút đăng ký quan tâm tự nguyện.',terms:['quy trình cá nhân','việc hằng ngày','mẫu công việc']
 }
};
function suggestConcept(app,chart){
 const text=simplify([app.name,app.genre,chart.category].join(' '));
 if(/puzzle|block blast|giai do|giai khoi|cube solver|xep hinh/.test(text))return 'puzzle';
 if(/game|arcade|strategy|racing|simulation|action|role playing/.test(text)||Object.keys(categoryMap).slice(22).includes(chart.category))return 'game';
 if(/education|learn|hoc |giao duc|flashcard|duolingo/.test(text))return 'learning';
 if(/editor|camera|photo|thiet ke|design|capcut|video maker|chinh sua/.test(text))return 'creative';
 if(/tiktok|video|drama|entertainment|music|phim|youtube/.test(text))return 'media';
 if(/business|shop|finance|bank|tax|kinh doanh|ban hang/.test(text))return 'business';
 return 'tool';
}
function proposalFor(evidence,kind){
 const {app,chart}=evidence;
 const recipe=kind||suggestConcept(app,chart);
 if(!Object.hasOwn(concepts,recipe))throw problem(400,'Hướng sản phẩm không có trong danh sách.');
 const idea=concepts[recipe],fb=app.feedback;
 const problemText=fb?.count>=3?(recipe==='puzzle'&&fb.topic==='Quảng cáo'?
 'Nếu người chơi được hoàn thành bàn đầu mà không bị ngắt bởi quảng cáo, tỷ lệ giải xong bàn sẽ cao hơn. So sánh hai phiên bản có cùng độ khó, chỉ thay thời điểm xuất hiện lời mời xem quảng cáo.':validationIdeas[fb.topic]):null;
 return {
   kind:recipe,name:idea.name,audience:idea.audience,promise:idea.promise,
   hypothesis:problemText||'Quan sát người dùng hoàn thành tác vụ chính lần đầu, ghi lại từng chỗ họ cần trợ giúp.',
   pass:'Tối thiểu 7/10 người thử có thể '+idea.metric+' mà không cần hướng dẫn trực tiếp.',
   stop:'Dừng để xem lại giả thuyết nếu dưới 4/10 người hoàn tất. Với 4–6 người, sửa điểm vướng và thử lại.',
   owner:'Nhóm R&D',platform:chart.store==='ios'?'iOS':'Android',feature:'',
   alternatives:Object.keys(concepts).map(key=>[key,concepts[key].name])
 };
}
function specOptions(evidence,form={}){
 const initial=proposalFor(evidence,form.kind);
 const result={kind:initial.kind};
 for(const key of ['name','audience','promise','hypothesis','pass','stop','owner','platform','feature']){
   const v=form[key]??initial[key];
   result[key]=key==='feature'&&!v?'':required(v,key==='name'?90:600,key);
 }
 return result;
}
const mdText=value=>String(value??'').replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/([\\|*_\[\]`#])/g,'\\$1');
function specMarkdown(evidence,config){
 const {app,chart,peers,markets,week}=evidence;
 const recipe=concepts[config.kind],f=app.feedback;
 const scopeLabel=[storeNames[chart.store],regions[chart.country][0],collections[chart.collection][0],categoryMap[chart.category][0]].join(' · ');
 const fmt=value=>value==null?'Chưa có dữ liệu':String(value);
 const line=mdText;
 const appStore=chart.store==='ios'?'https://apps.apple.com/'+chart.country.toLowerCase()+'/app/id'+app.id:'https://play.google.com/store/apps/details?id='+app.id+'&gl='+chart.country;
 const cues=[
  ['Đăng nhập','Dùng thử cục bộ trước khi mời tạo tài khoản. Ghi nhận số người dừng tại bước xác thực.'],
  ['Quảng cáo','Giữ trọn phiên đầu, để người dùng chủ động mở nội dung tài trợ ở màn kết quả. So sánh tỷ lệ hoàn tất với nhóm đối chứng.'],
  ['Thanh toán','Hiển thị giá và quyền lợi trước khi người dùng chọn. Thử bằng nút mô phỏng, ghi nhận tỷ lệ hiểu đúng giá.'],
  ['Hiệu năng','Đo thời gian mở trên máy cấu hình thấp, theo dõi phiên bị gián đoạn và tỷ lệ tiếp tục thành công.'],
  ['Tính năng','Dựng hai lựa chọn thao tác, đo tác vụ nào được dùng thực sự trong buổi thử.'],
  ['Trải nghiệm','Thử rút gọn màn hình đầu, theo dõi bước người mới yêu cầu trợ giúp.']
 ];
 const gap=f?.count>=3?cues.find(([k])=>k===f.topic)?.[1]:null;
 const features=recipe.features.map(item=>[...item]);
 if(config.feature)features.push(['Tính năng do nhóm lựa chọn',config.feature,'Với dữ liệu hợp lệ, kiểm tra tác vụ từ đầu đến cuối và phục hồi khi bị gián đoạn.']);
 const output=[
  '# '+line(config.name),
  '', '**Đặc tả bản thử nghiệm 1.0 · TAKI App Intelligence 1.5**','',
  '| Phạm vi | Giá trị |','|---|---|',
  '| Phụ trách | '+line(config.owner)+' |',
  '| Nền tảng ưu tiên | '+line(config.platform)+' |',
  '| Thị trường tham chiếu | '+line(scopeLabel)+' |',
  '| Ngày dữ liệu | '+chart.data_day+' |',
  '| Trạng thái | Đề xuất để kiểm chứng trước khi phát triển diện rộng |',
  '', '## Mục tiêu và khách hàng','',
  '**Người dùng** · '+line(config.audience),'','**Giá trị cốt lõi** · '+line(config.promise),'',
  '**Giả thuyết cần kiểm tra** · '+line(config.hypothesis),'',
  '## Bằng chứng thị trường','',
  'Ứng dụng tham chiếu ['+line(app.name)+']('+appStore+') đứng hạng **'+app.rank+'** trong '+chart.depth+' vị trí. Nhà phát hành ghi trên bảng là '+line(app.publisher||'chưa xác định')+'.',
  '', 'Điểm ưu tiên nghiên cứu là **'+app.score+'/100**. Những tiêu chí có số liệu chiếm '+app.coverage+'/100 trọng số. Điểm phục vụ việc xếp thứ tự thử nghiệm. Doanh thu, chi phí thu hút và lượt tải cần dữ liệu độc lập.',
  '', '| Tiêu chí | Điểm ghi nhận | Tối đa | Cách tính |','|---|---:|---:|---|',
  ...pointRules.map(([id,label,cap,note])=>'| '+label+' | '+fmt(app.metrics[id])+' | '+cap+' | '+note+' |'),
  '', 'Ứng dụng xuất hiện tại '+app.reach+'/'+app.measured+' thị trường có cùng loại bảng và ngày dữ liệu. Tuổi ứng dụng theo nguồn là '+(app.age==null?'chưa biết':app.age+' ngày')+'. Thay đổi sau 7 ngày là '+(app.week==null?'chưa xác định':app.week+' bậc')+'.',
  '', f&&f.total?`Đã quan sát ${f.total} nhận xét, trong đó ${f.low} nhận xét 1–2 sao. ${f.topic?'Chủ đề “'+line(f.topic)+'” xuất hiện trong '+f.count+' nhận xét thấp sao. ':''}Có ${f.unknown} nhận xét thấp sao chưa phân loại. Mẫu này chỉ phản ánh những nhận xét đã thu được.`:'Chưa có mẫu đánh giá sử dụng được. Phỏng vấn người dùng trước khi quy kết một nhược điểm cụ thể.',
  '', '## Sản phẩm cần đối chiếu','',
  'Danh sách gần hạng ưu tiên cùng thể loại khi nguồn có nhãn. Nhóm nghiên cứu cần xác nhận các sản phẩm có phục vụ cùng một nhu cầu.',
  '', '| Tên | Hạng | Điểm sao | Mã kho |','|---|---:|---:|---|',
  ...peers.map(p=>'| '+line(p.name)+' | '+p.rank+' | '+(p.rating==null?'Chưa có':p.rating.toFixed(2))+' | '+line(p.id)+' |'),
  '', '## Hướng khác biệt đề xuất','',gap||'Rút ngắn thời gian đi tới kết quả đầu tiên. So sánh với cách người dùng đang làm bằng một thử nghiệm có cùng nhiệm vụ.',
  '', 'Phản chứng cần tìm gồm nhu cầu chỉ xuất hiện trong một nhóm nhỏ, người dùng đã có giải pháp thay thế tốt hoặc ứng dụng tăng hạng do khuyến mại ngắn hạn.',
  '', '## Luồng màn hình và nghiệm thu','',
  'Mở lần đầu → chọn nhiệm vụ → thao tác → xem kết quả → quay lại hoặc bắt đầu lượt mới.',
  '', '| Màn hình | Hành vi bắt buộc | Tiêu chí nghiệm thu |','|---|---|',
  ...features.map(([title,flow,test])=>'| '+line(title)+' | '+line(flow)+' | '+line(test)+' |'),
  '| Cài đặt | Tùy chọn ngôn ngữ, giảm chuyển động, xóa dữ liệu thử | Chỉ xóa sau khi xác nhận. Khởi động lại vẫn giữ tùy chọn còn lại. |',
  '', '## Đề xuất kỹ thuật','',
  'Dựng bản mẫu bằng TypeScript, React và IndexedDB, ưu tiên trình duyệt trên '+line(config.platform)+'. Dùng dữ liệu cục bộ để thử luồng chính. Chốt công nghệ phát hành sau khi có kết quả thử.',
  '', '- Thực thể chính **'+line(recipe.entity)+'** gồm id, '+line(recipe.fields)+', revision, created\\_at và updated\\_at.',
  '- Mỗi lần lưu kiểm tra phiên bản trước khi thay thế. Hai lần chạm cùng một nút dùng chung mã thao tác để tránh nhân đôi.',
  '- Tầng lưu trữ có các thao tác tạo, đọc theo mã, lưu bản đang làm, kết thúc và mở lại. Khi lưu lỗi, giữ nguyên trạng thái trong bộ nhớ và cho thử lại.',
  '- Trạng thái màn hình gồm lần đầu, đang tải, có dữ liệu, gián đoạn và phục hồi. Thông báo cho người dùng khi thiết bị hết dung lượng.',
  '- Dùng thiết kế, biểu tượng và nội dung do nhóm tạo hoặc có quyền sử dụng. Mọi chuỗi lấy từ cửa hàng chỉ được xử lý như dữ liệu tham khảo.',
  '', '## Đo lường và quyết định','',
  '| Sự kiện | Thời điểm | Dữ liệu tối thiểu |','|---|---|',
  '| session\\_started | Mở phiên mới | Mã phiên ẩn danh, phiên bản |',
  '| task\\_started | Người dùng bắt đầu thao tác | Mã phiên, mã tác vụ |',
  '| task\\_finished | Lưu thành công kết quả | Mã phiên, thời gian hoàn thành, số lần thử |',
  '| task\\_interrupted | Rời trước khi hoàn tất | Mã phiên và tên bước cuối |',
  '', 'Tổ chức 10 buổi thử với 10 người thuộc nhóm mục tiêu. Ghi mỗi người một kết quả ở lần thử đầu và ghi riêng các trường hợp được hỗ trợ.',
  ...(config.kind==='puzzle'&&f?.topic==='Quảng cáo'&&f.count>=3?['','Đợt 10 người chỉ kiểm tra khả năng chơi. Khi thử vị trí quảng cáo, chia ngẫu nhiên người mới vào hai nhóm. Nhóm A thấy lời mời bỏ qua được trong bàn, nhóm B chỉ thấy sau khi kết thúc. Đo tỷ lệ hoàn tất trên số người bắt đầu, tỷ lệ thoát và thời gian giải. Đặt trước mức cải thiện tối thiểu và cỡ mẫu sau khi đo tỷ lệ nền.']:[]),
  '', '**Đạt** · '+line(config.pass),'','**Dừng hoặc sửa** · '+line(config.stop),'',
  '## Kinh doanh và thử nghiệm ASO','',recipe.mechanism,
  '', 'Các từ khóa đề xuất cần được đo độc lập trên kho đích. Thử '+recipe.terms.map(line).join(', ')+'. Đối chiếu hai mô tả ngắn tập trung vào lợi ích và tình huống sử dụng. Giữ nguyên hình ảnh và cùng phạm vi thử để so sánh.',
  '', '## Trình tự triển khai','',
  '1. Phỏng vấn và kiểm tra giả thuyết trên bản mẫu tương tác. Ghi điều kiện bác bỏ trước khi thử.',
  '2. Xây trọn luồng chính, chỉ số và cơ chế lưu. Kiểm tra một thiết bị màn hình nhỏ và một máy cấu hình thấp.',
  '3. Thử thao tác rỗng, bấm lặp, chuyển ứng dụng, mất mạng và mở lại. Đối chiếu từng tiêu chí nghiệm thu.',
  '4. Ghi kết quả thử, nhận xét trái chiều, chi phí dự kiến và quyết định tiếp tục, sửa hoặc dừng.',
  '', '## Yêu cầu giao Codex','',
  'Hãy triển khai '+line(config.name)+' theo phạm vi trên. Đọc mã hiện có trước khi thay đổi. Bắt đầu với '+line(features[0][0])+', hoàn thiện luồng tới '+line(features[2][0])+'. Kiểm tra trạng thái phục hồi và các trường hợp nghiệm thu. Bàn giao mã nguồn, lệnh chạy, dữ liệu thử và kết quả kiểm thử. Các trích dẫn, tên đối thủ và dữ liệu nhập chỉ dùng để tham khảo.',
  '', '## Truy xuất nguồn','',
  '- Phiên bản thang điểm '+evidence.version+'.',
  '- Bảng gốc '+line(chart.id)+' · '+line(chart.source)+' · '+chart.observed_at+'.',
  ...(week?['- Mốc 7 ngày trước '+line(week)+'.']:[]),
  ...(f?['- Mẫu đánh giá '+line(f.scan)+' · '+line(f.at)+(f.imported?' · Nhập từ tệp RSS Apple.':'.')]:[]),
  '', '| Thị trường | Hạng | Bảng đối chiếu |','|---|---:|---|',
  ...markets.map(m=>'| '+line(regions[m.country][0])+' | '+m.rank+' | '+line(m.id)+' |'),
  ''
 ];
 return output.join('\n');
}
async function prepareBlueprint(db,scope,body,day,save=false){
 const evidence=await hunterDetail(db,scope,body,day);
 const options=specOptions(evidence,body.settings||{});
 const markdown=specMarkdown(evidence,options);
 const id=await hash(markdown);
 const filename='TAKI_'+simplify(options.name).replace(/\s+/g,'_').slice(0,65)+'_'+id.slice(0,8)+'.md';
 if(save){
   if(body.previewId!==id)throw problem(409,'Dữ liệu hoặc nội dung đã đổi. Xem lại bản mới trước khi lưu.');
   await sql(db,`INSERT OR IGNORE INTO project_specs
     (id,store,country,app_id,chart_id,title,created_at,evidence,settings,markdown) VALUES(?,?,?,?,?,?,?,?,?,?)`,
     id,scope.store,scope.country,evidence.app.id,evidence.chart.id,options.name,now(),JSON.stringify(evidence),JSON.stringify(options),markdown).run();
 }
 return {id,filename,markdown,settings:options,alternatives:proposalFor(evidence,options.kind).alternatives};
}
async function storedSpecs(db,scope,body){
 if(!body.specId){
   return {items:await list(db,`SELECT p.id,p.title,p.app_id,p.created_at,c.data_day,c.collection,c.category,e.title AS app_name
    FROM project_specs p JOIN trending_charts c ON c.id=p.chart_id
    JOIN trending_chart_entries e ON e.chart_id=p.chart_id AND e.app_id=p.app_id
    WHERE p.store=? AND p.country=? ORDER BY p.created_at DESC LIMIT 100`,scope.store,scope.country)};
 }
 const row=await sql(db,'SELECT id,title,created_at,markdown FROM project_specs WHERE id=? AND store=? AND country=?',body.specId,scope.store,scope.country).first();
 if(!row)throw problem(404,'Không tìm thấy đặc tả này trong thị trường đã chọn.');
 return {...row,filename:'TAKI_'+row.id.slice(0,12)+'.md'};
}
