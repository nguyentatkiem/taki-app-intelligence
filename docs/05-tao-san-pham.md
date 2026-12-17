<a name="top-5"></a>

[← TAKI App Intelligence](../README.md) · [Mục lục 33 màn hình](README.md)

# 05 · AI App Factory và AI App Builder

Chọn công cụ theo việc cần bàn giao. Hai luồng đều tạo tài liệu và bản mẫu tương tác. Nhóm lập trình vẫn cần triển khai, kiểm thử với người dùng và chuẩn bị phát hành.

| Khi nào dùng | Bắt đầu từ đâu | Đầu ra |
|---|---|---|
| Muốn chọn ngách, tính chi phí và đề xuất thư viện | [AI App Factory](#factory) | ZIP 16 tệp kèm hướng dẫn Codex và danh mục repo |
| Đã có nhóm đối thủ, muốn tự viết mục tiêu và chọn tính năng | [AI App Builder](#builder) | ZIP 13 tệp kèm bản mẫu, lược đồ và ca kiểm thử |
| Chỉ cần tóm tắt một app | [Săn cơ hội](03-co-hoi.md#hunter) | Một tệp Markdown |
| Muốn giữ căn cứ theo từng nước | [Cơ hội quốc tế](03-co-hoi.md#scanner) | ZIP 14 tệp kèm phân tích thị trường |

[AI App Factory](#factory) · [App mới & tăng hạng](#factory-radar) · [Ước tính lượt tải và doanh thu](#factory-forecast) · [Đọc lại phép tính đã lưu](#forecast-result) · [Chọn thư viện trong GitHub & dự án](#factory-build) · [Xuất bộ dự án cho Codex](#factory-zip) · [AI App Builder](#builder) · [Định hình sản phẩm](#builder-input) · [Thử bản mẫu, lưu và tải đặc tả](#builder-pack)

---

<a name="factory"></a>

## AI App Factory

[Mở trên localhost](http://127.0.0.1:8787/#p=factory) · [Đầu chương](#top-5)

Mở **Tổng quan CEO**, chọn Việt Nam, ngày có bảng và đơn giá ngày công. Thử các bộ lọc **Ít đối thủ**, **Có phản ánh** hoặc **MVP ≤ 8 ngày**. Trở về **Tất cả ngách** để tìm **Dựng video ngắn**. Tên và thứ tự phụ thuộc dữ liệu đã thu.

- **Đọc điểm.** Trong ví dụ, điểm thị trường 68, bằng chứng MVP 8 và thương mại 81. Áp trọng số 65%, 25% và 10% được 54,3, làm tròn thành 54/100. Bằng chứng cho nhu cầu cụ thể còn yếu.
- **Tính chi phí.** TAKI Cắt Đơn dự kiến 9–16 ngày công × 1,5 triệu đồng = 13,5–24 triệu đồng. Bổ sung ngân sách thử nghiệm, hạ tầng và phân phối nếu có.
- **Chọn hành động.** Bấm **Xem đối thủ** để kiểm tra các mã tham chiếu. Mời năm chủ shop thử tạo ba đoạn mở đầu, quan sát chỗ họ mắc và ghi [Kết quả MVP](04-kiem-chung.md#experiments). Khi đã rõ phạm vi, chọn **Chọn repo & tạo dự án**.

[![Tổng quan CEO với ngách Dựng video ngắn, các app tham chiếu và đề xuất TAKI Cắt Đơn](images/factory.webp)](images/factory.webp)

<a name="factory-radar"></a>

## App mới & tăng hạng

Trong **AI App Factory → App mới & tăng hạng**, chọn loại bảng và danh mục. Gõ tên để tìm, sau đó bấm **Hồ sơ** hoặc **Ước tính** ở dòng ứng dụng.

| Bộ lọc | Cách đọc |
|---|---|
| Ra mắt 30 ngày | Dựa vào ngày phát hành do cửa hàng cung cấp. Kiểm tra quốc gia đang quan sát. |
| Mới vào bảng | Một ứng dụng đã tồn tại lâu vẫn có thể vừa xuất hiện trong bảng. |
| Tăng nhanh | Tăng ít nhất 10 bậc sau một ngày hoặc 20 bậc sau bảy ngày ở đúng bảng và nguồn. |

Ngưỡng bảy ngày của [Cơ hội quốc tế](03-co-hoi.md#scanner) là 25 bậc và có điều kiện Top 50. Hai danh sách có thể khác nhau. Không tự đặt hạng 101 cho ứng dụng thiếu mốc.

[![Bảng theo dõi ứng dụng vừa phát hành, biến động một và bảy ngày, hồ sơ và ước tính](images/factory-radar.webp)](images/factory-radar.webp)

<a name="factory-forecast"></a>

## Ước tính lượt tải và doanh thu

1. Mở **AI App Factory → Ước tính**, chọn một ứng dụng có hạng. Ảnh dùng CapCut trên App Store Việt Nam. Đặt tiền tệ `VND`, hệ số hạng `1`, nguồn `Số liệu mẫu để tập tính`.
2. Dán bảy dòng bên dưới, không thêm tiêu đề. Thứ tự mỗi dòng là mã app, hạng, lượt tải bình quân ngày và doanh thu bình quân ngày. **Đây là số tự tạo để thử công thức. Không dùng kết quả này để báo cáo doanh số của CapCut.**

```text
8100001,2,1310,4560000
8100002,4,1220,4420000
8100003,6,1130,4280000
8100004,8,1040,4140000
8100005,10,950,4000000
8100006,12,860,3860000
8100007,14,770,3720000
```

3. Bấm **Tính kịch bản** để xem thử. **Tính và lưu** thêm kết quả vào danh sách đã lưu trên máy. Khi dùng thật, thay bằng các app độc lập cùng kho, nước, danh mục, loại bảng, thời kỳ và đơn vị tiền. Để trống chỉ số thiếu.
4. Nếu đã nhập báo cáo ở [App của tôi](03-co-hoi.md#owned), có thể xóa toàn bộ các dòng mốc và dùng dữ liệu phù hợp từ báo cáo riêng. Kiểm tra định nghĩa chỉ số của từng cửa hàng.

[![Chọn app, hệ số hạng, nguồn và nhập bảy mốc tham chiếu minh họa](images/factory-forecast.webp)](images/factory-forecast.webp)

<a name="forecast-result"></a>

## Đọc lại phép tính đã lưu

Với hệ số bằng 1, mỗi mốc được nhân với hạng tham chiếu rồi chia cho hạng mục tiêu. Ví dụ dòng đầu cho 1.310 × 2 ÷ 15 ≈ 174,67 lượt/ngày khi app mục tiêu ở hạng 15. Giá trị giữa của bảy ước tính là 554,67 lượt/ngày ở mốc cuối trong ảnh.

Trong cửa sổ 30 ngày chỉ có **5 ngày có hạng**. Quy đổi 30 ngày bằng tổng ước tính của năm ngày chia 5 rồi nhân 30. Số quy đổi phụ thuộc giả định rằng các ngày thiếu giống nhóm ngày đã thấy. Khoảng nhỏ nhất đến lớn nhất cho biết độ phân tán. Khoảng tin cậy trung vị cần ít nhất sáu mốc độc lập có tính đại diện. Bảy dòng giả lập chỉ minh họa cách giao diện trình bày.

Mở **Giả định của mô hình** và **Thứ hạng đã dùng** để kiểm tra từng ngày. Chọn **Xuất JSON** để đối chiếu hoặc **Kịch bản đã lưu → Mở** để truy lại phép tính cũ.

[![Kết quả minh họa với năm ngày có hạng trong 30 ngày, các khoảng giá trị và nút Xuất JSON](images/forecast-result.webp)](images/forecast-result.webp)

<a name="factory-build"></a>

## Chọn thư viện trong GitHub & dự án

Từ ngách đã chọn, vào **AI App Factory → GitHub & dự án**. Kiểm tra tên, khách hàng và mục tiêu. Dùng **Theo ngách** để lọc danh mục hoặc **Tìm trên GitHub** để tra cứu bổ sung khi có mạng. Kết quả tìm kiếm được lưu đệm 24 giờ.

1. Mở liên kết repo. Xem phần chức năng cần dùng, phiên bản, ví dụ, tình trạng bảo trì và nền tảng hỗ trợ.
2. Mở cột giấy phép. Mã SPDX chỉ là bước lọc đầu tiên. Đối chiếu LICENSE, NOTICE, phụ thuộc, model và tài sản tại phiên bản sẽ dùng. Ghi riêng phần còn phải xác minh.
3. Chọn trong các dòng **Có thể xem xét**. Đối với TAKI Cắt Đơn, thử trước việc cắt ba bản video trên thiết bị mục tiêu rồi mới quyết định giữ thư viện nào.
4. Nhập **Tên sản phẩm**, chọn **iOS và Android**, **Web / PWA** hoặc **Web và mobile**.

[![Bảng thư viện với tên repo, giấy phép, ngày cập nhật và tình trạng xét chọn](images/factory-build.webp)](images/factory-build.webp)

<a name="factory-zip"></a>

## Xuất bộ dự án cho Codex

Bấm **Tạo bộ dự án Codex** → đợi hiện tên và số tệp → **Tải dự án**. Muốn tải lại, tìm đúng **Ngày bằng chứng** và **Thời điểm lưu** trong **Dự án đã tạo**, chọn **Tải ZIP**.

Bộ 16 tệp gồm [13 tệp nền](#builder-pack) và ba tệp mở rộng sau.

| Tệp | Dùng để làm gì |
|---|---|
| `13_thu_vien.md` | Đánh dấu thư viện sẽ thử và các điều kiện tích hợp. |
| `14_codex.md` | Giao phạm vi triển khai đầu tiên cùng yêu cầu kiểm tra. |
| `15_repositories.json` | Tra lại tên repo, liên kết và dữ liệu mô tả đã chọn. |

ZIP chứa thông tin tham khảo. Thao tác này không sao chép mã nguồn thư viện, đẩy commit lên GitHub hay phát hành ứng dụng. Trước khi giao việc, kiểm tra các tệp để tránh gửi thông tin nội bộ ngoài phạm vi cho phép.

**Gợi ý giao việc cho Codex sau khi giải nén**

> Đọc 00_BAT_DAU.md, 01_san_pham.md, 13_thu_vien.md và 14_codex.md. Dựng trước luồng chọn một video mẫu, tạo ba đoạn mở đầu và xem lại từng bản. Chỉ dùng nội dung thử có quyền sử dụng. Nêu cách chạy và kiểm thử, các thư viện thực sự đã tích hợp, phần còn mô phỏng và kết quả đo thời gian. Giữ thanh toán và phát hành ở trạng thái tắt.

[![Kết quả TAKI Cắt Đơn gồm 16 tệp cùng nút Tải dự án và lịch sử ZIP](images/factory-zip.webp)](images/factory-zip.webp)

<a name="builder"></a>

## AI App Builder

[Mở trên localhost](http://127.0.0.1:8787/#p=builder) · [Đầu chương](#top-5)

Chọn quốc gia và ngày → **Chọn ngách thị trường**. Giữ từ hai đến tám hồ sơ có tác vụ tương tự, ít nhất một hồ sơ thuộc ngách chính. Cùng một thương hiệu trên hai kho được tính là hai hồ sơ.

Đọc **Tổng hợp lựa chọn**. Trong ví dụ chỉ có một trong năm hồ sơ có mẫu nhận xét. Nếu đang xem ngày hiện tại, dùng **Lấy hồ sơ còn thiếu** khi cần. Khi chưa đủ bằng chứng, ghi rõ giả định cần kiểm tra rồi bấm **Định hình sản phẩm**.

[![Chọn ngách Dựng video ngắn, nhóm năm hồ sơ tham chiếu và độ đầy đủ của từng nguồn](images/builder.webp)](images/builder.webp)

<a name="builder-input"></a>

## Định hình sản phẩm

| Trường | Ví dụ điền cho TAKI Cắt Đơn |
|---|---|
| Khách hàng mục tiêu | Chủ shop tự quay và đăng video bán hàng |
| Lợi ích chính | Tạo ba đoạn mở đầu từ một cảnh quay, giữ nguyên phần giới thiệu |
| Nền tảng | Web di động / PWA |
| Ưu tiên khác biệt | Tốc độ thao tác |
| Mục tiêu của ít nhất 7/10 người thử | Xuất đủ ba bản trong năm phút và nhận biết đúng từng bản |
| Tính năng bổ sung | Tiếp tục khi gián đoạn, xuất kết quả riêng tư |

Chọn mô hình kinh doanh. Chỉ điền giá và số đơn vị bán mỗi tháng khi có cả hai giả định. Dùng **Chọn lại đối thủ** để sửa nhóm tham chiếu hoặc bấm **Tạo bộ đặc tả**. Mục tiêu 7/10 dành cho đợt thử định lượng, tách riêng với buổi quan sát ban đầu cùng năm người.

[![Các trường khách hàng, lợi ích chính, nền tảng, mục tiêu dùng thử và phương án kiếm tiền](images/builder-input.webp)](images/builder-input.webp)

<a name="builder-pack"></a>

## Thử bản mẫu, lưu và tải đặc tả

1. Bấm **Thử bản mẫu**. Đi hết một lượt theo tác vụ chính. Dùng **Chỉnh sửa** và tạo lại nếu mục tiêu hay luồng chưa khớp.
2. Chọn **Lưu phiên bản** để giữ đúng nội dung vừa xem. Khi cần truy lại, vào **Đã lưu → Mở bản lưu**. Bấm **Tải tệp** để lấy một phần hoặc **Tải ZIP** để lấy cả bộ.
3. Giải nén và đọc theo vai trò. Các số lượng màn hình, đầu việc và ca kiểm thử trong ảnh chỉ áp dụng cho ví dụ đang mở.

| Người dùng | Tệp nên mở |
|---|---|
| Người giao việc | `00_BAT_DAU.md`, `01_san_pham.md`, `02_doi_thu.md` |
| Thiết kế | `03_man_hinh.md`, `11_ban_mau.html` |
| Lập trình | `04_kien_truc.md`, `05_schema.sql`, `06_openapi.json`, `10_project.json` |
| Sản phẩm và kiểm thử | `07_thu_phi_va_do_luong.md`, `08_kiem_thu.md`, `09_backlog.csv`, `12_kiem_tra.py` |

Mở `11_ban_mau.html` trong trình duyệt để xem bản mô phỏng. Trong thư mục giải nén, chạy lệnh sau để kiểm tra ràng buộc SQLite và cấu trúc API cơ bản.

```bash
python3 12_kiem_tra.py
```

Khi lệnh chạy thành công, nhóm vẫn cần thực hiện các ca trong `08_kiem_thu.md` trên ứng dụng được triển khai. Muốn đưa hướng thử nghiệm vào bản tin, xem [Bản tin CEO](06-van-hanh.md#factory-archive).

[![Bản xem trước có 5 hồ sơ, 9 màn hình, 11 đầu việc, 25 ca kiểm thử và 13 tệp](images/builder-pack.webp)](images/builder-pack.webp)

---

[← Kiểm chứng sản phẩm](04-kiem-chung.md) · [Mục lục](README.md) · [Báo cáo và vận hành →](06-van-hanh.md)
