// Scope and effort refer to a new, single-platform pilot with original assets.
const moneyEfforts={
 local:{label:'Thấp',days:[4,8],fit:25,work:'Một luồng cục bộ, lưu trên máy và xuất kết quả.'},
 media:{label:'Vừa',days:[9,16],fit:17,work:'Có xử lý ảnh, âm thanh hoặc tương tác cần thử trên thiết bị.'},
 shared:{label:'Cao hơn',days:[17,28],fit:8,work:'Có nhiều người dùng, đồng bộ hoặc xử lý phụ thuộc dịch vụ.'}
};
const moneyExtra=[
 ['filmcam','Ảnh phim','TAKI Màu Sản Phẩm','Chủ shop tự chụp ảnh','Áp ba bộ màu cố định lên ảnh cùng một sản phẩm và xuất ảnh so sánh.','film camera|aesthetic camera|nightcap camera|may anh film|film simulation camera|vintage phone cam|chromagraph camera|proshot','media','Thử bán bộ màu theo nhóm hàng.'],
 ['cards','Thẻ ghi nhớ','TAKI Thẻ Chốt Đơn','Đội sales học sản phẩm mới','Tạo thẻ hỏi đáp từ một bảng sản phẩm, ôn lại thẻ sai và lưu tiến độ trên máy.','flashcards|ankimobile|ankidroid|anki pro','local','Bán thử một bộ thẻ theo ngành.'],
 ['scanpdf','Quét tài liệu','TAKI Hồ Sơ Gọn','Nhân viên hành chính đi hiện trường','Chụp nhiều trang, sắp thứ tự và xuất một tệp PDF có mã công việc.','pdf scanner|may quet pdf|camscanner|pdf all|scanner pro|scan pdf','media','Thử phí một lần cho bộ mẫu trang bìa và xuất theo lô.'],
 ['widget','Tiện ích màn hình','TAKI Lịch Ca','Hộ kinh doanh làm việc theo ca','Hiển thị ca làm tiếp theo từ lịch do người dùng nhập bằng một widget.','widget|widgets|widgetsmith','media','Thử bán mẫu lịch trực theo nghề.'],
 ['dial','Mặt đồng hồ','TAKI Đồng Hồ Ca','Người làm việc theo phiên','Tạo một mặt đồng hồ có nhắc nghỉ và vòng theo dõi phiên tập trung.','watch face|watchface|wear os face','media','Thử bán bộ mặt đồng hồ cho một dòng thiết bị.'],
 ['record','Thu âm và nhịp','TAKI Luyện Giọng','Người dẫn live và giáo viên','Thu bài nói ngắn, phát lại và đánh dấu vị trí cần sửa.','recorder|ghi am|song recorder|vocal pitch|metronome|chromatic tuner|fl studio|audio evolution|audio player','media','Kiểm tra nhu cầu trả phí cho bộ bài luyện giọng.'],
 ['examkit','Luyện đề theo nghề','TAKI Đề Theo Ca','Học viên thi chứng chỉ nghề','Làm một bộ câu hỏi tự soạn và ôn lại theo nhóm lỗi.','theory test|theory trainer|life in the uk test|multiple choice|driving theory|tnmaker','local','Thử bán một bộ đề nguyên bản cho một lớp.'],
 ['noteshelf','Ghi chú và đọc lại','TAKI Sổ Trích','Người đọc tài liệu để đào tạo nội bộ','Lưu đoạn trích do người dùng nhập, gắn chủ đề và xuất đề cương một trang.','read later|focused writing|digital planner|readera|goodnotes|notability|paper planner','local','Bán thử bộ mẫu ghi chú phục vụ đào tạo.'],
 ['icons','Bộ biểu tượng','TAKI Icon Việt','Người tự thiết kế giao diện điện thoại','Xem trước và xuất một bộ biểu tượng tự vẽ theo bảng màu.','icon pack|iconpack','local','Thử bán một bộ biểu tượng cùng phong cách.'],
 ['promptkit','Mẫu lệnh AI','TAKI Sổ Lệnh Ảnh','Đội nội dung chạy quảng cáo','Chọn mẫu, điền thông số sản phẩm và xuất câu lệnh ảnh để thử trong công cụ có sẵn.','ai image prompts|promptgen|prompt generator','local','Thử bán bộ mẫu lệnh cho một ngành hàng.'],
 ['sketch','Vẽ và phác thảo','TAKI Phác Mẫu','Người bán hàng nhận yêu cầu tùy chỉnh','Phác mẫu bằng ba bút, ghi kích thước và xuất ảnh để khách duyệt.','procreate|easy sketch|ibis paint|line art|infinite painter','media','Thử bán thư viện khung phác theo sản phẩm.']
].map(([key,label,name,audience,promise,terms,effort,price])=>({key,label,name,audience,promise,aliases:terms.split('|'),effort,price}));
const moneyLocal=new Set(['assistant','wallet','marketplace','files','social','learning','logic','chess','food','messaging']);
const moneyShared=new Set(['rides','fitness','location']);
const moneyCatalog=[...moneyExtra,...nicheCatalog.map(t=>({...t,effort:moneyLocal.has(t.key)?'local':moneyShared.has(t.key)?'shared':'media'}))];
const moneyTopicMap=new Map(moneyCatalog.map(t=>[t.key,t]));
function moneyMatch(title,isGame){
 const name=' '+simplify(title)+' ';
 if(!isGame){
  for(const t of moneyExtra){
   const word=t.aliases.find(x=>name.includes(' '+x+' '));
   if(word)return {key:t.key,word};
  }
 }
 return matchTopic(title,isGame?'games':'all')||(!isGame?matchTopic(title,'games'):null);
}
const moneyRules=[
 'Mỗi mã ứng dụng được xét riêng theo kho và thị trường. Mỗi bảng lấy tối đa 100 vị trí, chọn lần ghi mới nhất trong ngày. Bảng tổng hợp và trò chơi có thể trùng ứng dụng.',
 'Hạng tốt nhất đóng góp tối đa 45 điểm, với 45 cho hạng 1–5, 38 cho 6–10, 30 cho 11–25, 20 cho 26–50 và 10 cho 51–100. Có mặt trong cả hai loại bảng đóng góp 15 điểm.',
 'Tích lũy tối đa 15 điểm khi xuất hiện nhiều ngày trong tháng, cộng 3 điểm cho mỗi ngày sau ngày đầu. Mỗi ngày chỉ tính một lần. Phạm vi MVP một người đóng góp 25, 17 hoặc 8 điểm theo độ khó.',
 'Top 100 trong ngày chỉ gồm hồ sơ có tên khớp với một ý tưởng MVP cụ thể. Chi phí là giả định công lao động của một người cho bản thử nghiệm một nền tảng. Phí vận hành, phí cửa hàng, bản quyền, tiếp thị và việc tích hợp thanh toán cần dự toán riêng.',
 'Danh mục tháng dùng dữ liệu từ đầu tháng đến ngày đang xem, gộp theo ý tưởng và chọn tối đa ba thử nghiệm khác nhau. Ưu tiên một tiện ích trả phí phạm vi hẹp và một ngách có hạng doanh thu nếu có, rồi bổ sung theo điểm. Số tiền doanh thu, lượt mua và lợi nhuận của đối thủ chưa có trong nguồn.'
];
