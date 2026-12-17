<a name="top-6"></a>

[← TAKI App Intelligence](../README.md) · [Mục lục 33 màn hình](README.md)

# 06 · Báo cáo và vận hành

Chọn báo cáo theo người đọc. Bản tin ngày bám theo một bảng cụ thể. [Cơ hội quốc tế](03-co-hoi.md#scanner) so sánh giữa 32 thị trường. **AI App Factory → Bản tin** dành cho cuộc họp chọn ý tưởng và phân công thử nghiệm.

[Trợ lý AI](#assistant) · [Bản tin & báo cáo](#reports) · [Lập và mở lại bản tin CEO](#factory-archive) · [Máy Mac, lịch quét và sao lưu](#factory-local) · [Khôi phục bản sao và chuyển máy](#khoi-phuc) · [Xử lý sự cố thường gặp](#su-co) · [Đối chiếu V3.0 với bản vá V3.0.1](#phien-ban)

---

<a name="assistant"></a>

## Trợ lý AI

[Mở trên localhost](http://127.0.0.1:8787/#p=assistant) · [Đầu chương](#top-6)

Chọn kho, nước, bảng và ngày. Nhấn một gợi ý ở **Phân tích nhanh** hoặc nhập “Ứng dụng nào đứng đầu bảng hôm nay?” rồi bấm **Hỏi**. Đọc ngày và số vị trí được quan sát trước khi sử dụng câu trả lời. Mở **Nguồn đối chiếu** để kiểm tra hạng từng app.

Các câu như “Top 5 app nên nghiên cứu” giúp đi từ câu hỏi đến danh sách cần xem. Với câu hỏi về một đối thủ, chọn đúng app trước. Trợ lý dùng bộ nhận diện câu hỏi và phân loại nhận xét từ dữ liệu trong ứng dụng. Khi thiếu bằng chứng, hãy mở bảng hoặc hồ sơ nguồn.

[![Câu hỏi về nhóm ứng dụng dẫn đầu Việt Nam kèm năm kết quả và nguồn đối chiếu](images/assistant.webp)](images/assistant.webp)

<a name="reports"></a>

## Bản tin & báo cáo

[Mở trên localhost](http://127.0.0.1:8787/#p=reports) · [Đầu chương](#top-6)

1. Mở **Bản tin & báo cáo**. Chọn đúng kho, quốc gia, loại bảng, danh mục và ngày. Đối chiếu số vị trí cùng trạng thái có bảng so sánh.
2. Chọn **Lập bản tin từ số liệu** để tạo bản tin theo quy tắc. Mở **Hồ sơ** ở từng dòng để kiểm tra mã bảng và ứng dụng. Nếu thiếu bảng ngày liền trước cùng nguồn, giữ nguyên thứ hạng hiện tại và bỏ nhận định về mức tăng.
3. Chọn **Xuất CSV** khi cần lọc dữ liệu. Để in, chọn **In / PDF** rồi chọn đích lưu PDF trong trình duyệt. Làm lại cho kho thứ hai, đặt tên tệp kèm ngày và kho.

[![Bản tin App Store Việt Nam theo quy tắc với các nút CSV, In và mở hồ sơ](images/reports.webp)](images/reports.webp)

<a name="factory-archive"></a>

## Lập và mở lại bản tin CEO

Trong **AI App Factory**, chọn thị trường và ngày. Bấm **Tạo bản tin CEO** hoặc vào **Bản tin → Lập bản tin theo điểm**. Chọn **Lịch sử bản tin → Đọc bản tin** đúng ngày và giờ lưu. Mỗi bản có tối đa mười ý tưởng.

- Xem vấn đề, app tham chiếu, giả định chi phí và phép thử. Chọn **Tạo dự án** khi đã thống nhất phạm vi. Xem [hướng dẫn bàn giao](05-tao-san-pham.md#factory-build).
- Kiểm tra lại đơn giá ngày công hiện dùng rồi bấm **Tải báo cáo Markdown**. Giữ cả tên thị trường, ngày và mức chi phí khi so hai bản.
- Để chạy theo quy tắc, không cần khóa AI. Nếu muốn xếp thứ tự bằng mô hình cục bộ, mở Ollama có sẵn mô hình, vào **Máy Mac → Tìm mô hình Ollama**, chọn mô hình rồi trở lại **Bản tin**. Kiểm tra tên phương pháp trên kết quả.
- **Tìm thêm repo trên GitHub**, tự xếp thứ tự bằng AI và tự gửi Telegram là các lựa chọn riêng. Chỉ bật gửi tin khi đã kiểm tra kênh nhận và nội dung được phép chia sẻ. Dịch vụ ngoài có thể sử dụng hạn mức của tài khoản.

[![Lịch sử bản tin và danh sách ý tưởng có chi phí, phép thử, repo và nút Tạo dự án](images/factory-archive.webp)](images/factory-archive.webp)

<a name="factory-local"></a>

## Máy Mac, lịch quét và sao lưu

Thẻ **AI App Factory → Máy Mac** xuất hiện trên bản localhost. Ảnh dùng thư mục thử riêng `/tmp/TAKI-Docs`. Hãy đọc đường dẫn thực tế trong **Dữ liệu và sao lưu** trên máy của mình.

| Tác vụ | Thao tác và dấu hiệu hoàn tất |
|---|---|
| Xem lịch đang chạy | Kiểm tra ô quét lúc 04:30 giờ Việt Nam. Khi lịch bật, máy chủ có thể quét bù lúc mở sau giờ hẹn. Tắt trình duyệt chưa chắc đã dừng máy chủ. |
| Kiểm tra lần chạy | Bấm **Làm mới**, xem ngày, trạng thái, số bảng đã thu trên số đến hạn, ASO, mẫu nhận xét và chi tiết lỗi. **Quét ngay** khởi chạy một lượt thủ công. |
| Chọn bảng | Bấm **Đổi lịch từng bảng** để đến [Nguồn & vận hành](01-thi-truong.md#admin). Kiểm tra kho, nước, loại bảng, danh mục và chu kỳ. |
| Sao lưu toàn bộ | Bấm **Sao lưu ngay**. Chờ tên tệp mới trong **Bản sao SQLite** và bấm **Tải về**. Máy giữ bảy bản tự động gần nhất cùng các bản thủ công. Cất bản sao ở nơi chỉ người có quyền truy cập được. |
| Chuyển bảng một ngày | Chọn ngày ở đầu trang, **Xuất bảng ngày** rồi **Nhập bảng từ máy khác** ở máy nhận. Chỉ nhận JSON từ nguồn tin cậy. Kiểm tra bộ lọc, mã bảng và số vị trí sau nhập. Các bản ghi trùng được bỏ qua. |
| Thoát | Chờ kết thúc ghi dữ liệu. Chọn **Dừng máy chủ**. Nếu chạy từ Terminal, có thể dùng `Ctrl+C`. |

Tệp đồng bộ JSON chỉ chứa bảng xếp hạng của ngày đã chọn. Muốn giữ chiến dịch, kết quả thử, báo cáo riêng và lịch sử, dùng bản sao SQLite.

[![Điều khiển bộ quét lúc 04 giờ 30, chọn Ollama, tải bản sao và đồng bộ dữ liệu ngày](images/factory-local.webp)](images/factory-local.webp)

<a name="khoi-phuc"></a>

## Khôi phục bản sao và chuyển máy

1. Xác định đúng thư mục. Gói Mac dùng `~/Library/Application Support/TAKI App Intelligence/3.0/` và mã nguồn mặc định dùng `data/taki.sqlite` trong thư mục dự án. Nếu có đặt `TAKI_DB`, kiểm tra đường dẫn đã chọn.
2. Tạo bản sao thủ công, tải về và kiểm tra tệp. Dừng máy chủ trước khi can thiệp vào cơ sở dữ liệu.
3. Chuyển `taki.sqlite`, `taki.sqlite-wal` và `taki.sqlite-shm` nếu có vào cùng một thư mục dự phòng riêng. Giữ lại để có thể quay về trạng thái ban đầu.
4. Sao chép bản sao mong muốn thành `taki.sqlite` tại đúng thư mục dữ liệu. Mở lại ứng dụng. Đối chiếu ngày gần nhất, số vị trí một bảng quen thuộc, tên chiến dịch và lịch quét trước khi tiếp tục sử dụng.

Khi chưa có hồ sơ 3.0, bản Mac ưu tiên sao chép dữ liệu từ 2.5, sau đó mới đến 1.9. Nếu đã có hồ sơ 3.0, đừng xóa để kích hoạt chuyển dữ liệu. Hãy sao lưu và khôi phục có kiểm soát.

<a name="su-co"></a>

## Xử lý sự cố thường gặp

| Hiện tượng | Kiểm tra trước | Cách xử lý |
|---|---|---|
| Không mở được đường dẫn localhost | Máy chủ đang chạy trên máy nào và cổng bao nhiêu? | Mở lại ứng dụng Mac hoặc chạy `npm start`. Nếu cổng khác 8787, giữ địa chỉ máy chủ thực tế và thay phần bắt đầu bằng `#p=`. |
| Không thấy thẻ Máy Mac | Đang ở Site, bản mẫu hay localhost? | Mở trang chính của máy chủ cục bộ và vào **AI App Factory**. |
| Bảng trống | Đã chọn đúng ngày và phạm vi chưa? | Làm theo [lấy bảng đầu tiên](01-thi-truong.md#first). Kiểm tra [độ phủ](01-thi-truong.md#healthdata). Repo không chứa dữ liệu riêng của Site. |
| Thiếu biến động | Có đúng hai ngày liên tiếp cùng nguồn và có hạng của app ở cả hai ngày không? | Mở cả hai bảng. Nếu thiếu mốc, giữ dấu gạch. Quét lại hôm nay không tạo mốc hôm qua. |
| Nguồn trả lỗi hoặc giới hạn | Đọc tên kho, mã lỗi và thời điểm có thể thử lại. | Chờ theo giới hạn nguồn. Với Apple, có thể [nhập JSON từ đúng RSS](01-thi-truong.md#admin). Không đổi ngày của tệp để lấp khoảng trống. |
| Lịch chưa chạy | Máy chủ có mở, lịch có bật và bảng đã đến hạn chưa? | Nếu chạy thử với `TAKI_DISABLE_TIMER=1`, dừng tiến trình và mở lại bằng `npm start`. Kiểm tra lịch sử trước khi yêu cầu một lượt mới. |
| Ước tính trống hoặc thiếu khoảng tin cậy | App có hạng trong kỳ, có mốc phù hợp, cùng đơn vị và đủ mẫu chưa? | Xem [quy tắc mốc tham chiếu](05-tao-san-pham.md#factory-forecast). Không nhập số 0 thay chỉ số thiếu. |
| Lưu bị từ chối vì dữ liệu đã đổi | Đã sửa đầu vào sau khi xem trước hay có người lưu trước? | Giữ phần đang soạn, tải lại dữ liệu, đối chiếu rồi tạo bản xem trước mới. |

<a name="phien-ban"></a>

## Đối chiếu V3.0 với bản vá V3.0.1

Ảnh và thao tác trong sổ tay dựa trên [mã V3.0](https://github.com/nguyentatkiem/taki-app-intelligence/commit/81e427f16ccf1401714ad04b28ed9fbf0f48ca06). [Bản vá V3.0.1](https://github.com/nguyentatkiem/taki-app-intelligence/commit/b6ec9a2bb7e2f3ce486d1c0976279b6a30cd7226) được phát triển riêng. Khi dùng V3.0, lưu ý các điểm sau.

- Khi xem ngày cũ, kiểm tra ngày của từng mẫu từ khóa, nhận xét và bảng quốc tế. Có thể gặp dữ liệu mới hơn ngày đã chọn. Loại các mẫu này khỏi kết luận lịch sử.
- Nếu có nhiều lần lấy bảng trong ngày, đối chiếu thời điểm do cửa hàng công bố và mã bảng, nhất là sau khi đồng bộ máy khác.
- Trước khi bắt đầu thử MVP, kiểm tra tên ý tưởng và ngày phiếu. Nếu ý tưởng chưa có phiếu tương ứng, không ghi kết quả vào phiếu đang được chọn mặc định.

Bản vá bổ sung kiểm tra những trường hợp trên. Sao lưu trước khi chuyển phiên bản và dừng hẳn bản cũ. Cả hai gói Mac dùng chung thư mục dữ liệu 3.0.

---

[← AI App Factory và AI App Builder](05-tao-san-pham.md) · [Mục lục](README.md) · [Về trang dự án →](../README.md)
