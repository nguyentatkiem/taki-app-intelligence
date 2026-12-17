<a name="top-1"></a>

[← TAKI App Intelligence](../README.md) · [Mục lục 33 màn hình](README.md)

# 01 · Bảng xếp hạng và thị trường

Chọn đúng bảng và đọc biến động trước khi tìm ý tưởng. Mỗi bảng thuộc một kho, một quốc gia, một loại bảng, một danh mục và một ngày nguồn.

[Xem thử khi chưa kết nối cửa hàng](#demo) · [Lấy bảng đầu tiên](#first) · [Tổng quan thị trường](#overview) · [Bảng xếp hạng](#charts) · [Xu hướng](#trends) · [Thị trường quốc tế](#global) · [Độ phủ dữ liệu](#healthdata) · [Nguồn & vận hành](#admin) · [Mở trên màn hình hẹp](#mobile)

---

<a name="demo"></a>

## Xem thử khi chưa kết nối cửa hàng

Tại thanh trên cùng, chọn **Bản mẫu** hoặc mở [localhost/demo](http://127.0.0.1:8787/demo). Trang này dùng dữ liệu dựng sẵn để làm quen thao tác. Chọn **Mở dữ liệu thực** để về trang chính. Hai chế độ có thể hiển thị các mục khác nhau.

Nếu anh chị dùng cổng khác, giữ nguyên địa chỉ ứng dụng đang mở và thêm `/demo` sau số cổng. Các liên kết mở tính năng trong tài liệu dùng cổng mặc định 8787.

[![Giao diện mẫu mở từ đường dẫn demo](images/demo.webp)](images/demo.webp)

<a name="first"></a>

## Lấy bảng đầu tiên

1. Mở **Bảng xếp hạng**. Chọn **App Store**, **Việt Nam**, **Bảng gần nhất**, **Miễn phí** và **Tổng hợp**.
2. Bấm **Lấy bảng từ App Store**. Khi dữ liệu xuất hiện, kiểm tra ngày trong tiêu đề, tên nguồn và thời điểm ghi ở cuối trang.
3. Đổi kho sang **Google Play** và lấy tiếp bảng cùng phạm vi. Lần sau dùng **Cập nhật**. Muốn thu nhiều bảng, xem [Máy Mac](06-van-hanh.md#factory-local).

Việc tải bảng cần mạng. Chọn một ngày cũ chỉ đọc dữ liệu từng được ghi. Không thể tạo lịch sử bằng cách quét nhiều lần cùng ngày.

[![Trạng thái chưa có dữ liệu và nút Lấy bảng từ App Store](images/first.webp)](images/first.webp)

<a name="overview"></a>

## Tổng quan thị trường

[Mở trên localhost](http://127.0.0.1:8787/#p=overview) · [Đầu chương](#top-1)

- Chọn kho và quốc gia trước. Đọc **Độ sâu bảng** để biết số vị trí thực nhận. Ví dụ, với 100 vị trí, một app vắng mặt có thể đang nằm sau hạng 100.
- Kiểm tra mốc dưới **Tăng hạng**. Nếu chưa có bảng ngày trước, giữ kết luận ở mức mô tả hiện tại.
- Trong **Lịch sử thu thập**, chọn **Xem bảng** ở ngày cần kiểm tra. **Mở bản tin** đưa tới báo cáo của phạm vi đó.

[![Các chỉ số thị trường, nhóm dẫn đầu và lịch sử thu thập](images/overview.webp)](images/overview.webp)

<a name="charts"></a>

## Bảng xếp hạng

[Mở trên localhost](http://127.0.0.1:8787/#p=charts) · [Đầu chương](#top-1)

1. Chọn **Miễn phí**, **Trả phí** hoặc **Doanh thu cao**. Giữ **Tổng hợp** để xem toàn bảng hoặc chọn một danh mục cụ thể.
2. Gõ tên, mã app hoặc nhà phát hành. Dùng **Xem thêm** để mở rộng danh sách. Ô này chỉ lọc các dòng đã có. Để tìm ngoài bảng, vào [Tìm trên cửa hàng](02-doi-thu.md#discover).
3. Bấm tên app để xem hồ sơ. Tích các dòng cùng phạm vi rồi bấm **So sánh** hoặc dùng **Theo dõi** để đặt cảnh báo.
4. Bấm **CSV** để xuất bảng. Khi lưu để dùng lại, giữ cả ngày nguồn và tên kho trong tên tệp.

[![Danh sách ứng dụng, thứ hạng hôm trước, biến động và nút theo dõi](images/charts.webp)](images/charts.webp)

<a name="trends"></a>

## Xu hướng

[Mở trên localhost](http://127.0.0.1:8787/#p=trends) · [Đầu chương](#top-1)

Chọn **Tăng nhiều nhất** hoặc **Giảm nhiều nhất**, sau đó lọc **Tăng hạng**, **Giảm hạng**, **Mới vào** hay **Rời bảng**. Kiểm tra một phép tính bằng hai cột hạng.

| Hôm trước | Hôm nay | Cách đọc |
|---:|---:|---|
| 38 | 19 | Tăng 19 bậc, do 38 − 19 = 19 |
| 13 | 14 | Giảm 1 bậc |
| 5 | 5 | Giữ hạng |
| — | 12 | Thiếu hạng đối chiếu. Chỉ ghi mới vào nếu bảng có nhãn đó |

Hai ngày phải liền nhau, cùng nguồn và cùng phạm vi. Khi độ sâu khác nhau, dùng phần giao nhau để đánh giá ra vào. **Mới vào** chỉ nói đến việc xuất hiện trong bảng. Muốn biết ngày phát hành, xem [App mới & tăng hạng](05-tao-san-pham.md#factory-radar).

[![Bộ lọc tăng hạng, giảm hạng, mới vào và rời bảng](images/trends.webp)](images/trends.webp)

<a name="global"></a>

## Thị trường quốc tế

[Mở trên localhost](http://127.0.0.1:8787/#p=global) · [Đầu chương](#top-1)

Chọn một kho và một loại bảng. Đọc **Có dữ liệu** cùng **Đúng ngày hôm nay**. Ví dụ trong ảnh, 32 thị trường có lịch sử nhưng chỉ một thị trường có bảng đúng ngày. Xem cột **Ngày nguồn** trước khi so sánh. Bấm **Mở bảng** trên dòng quốc gia để kiểm tra trực tiếp.

Để so cùng một ngày giữa hai kho và tìm cơ hội ở nước ngoài, chuyển sang [Cơ hội quốc tế](03-co-hoi.md#scanner).

[![Bảng tổng hợp theo nước kèm độ sâu, ngày nguồn và trạng thái lịch](images/global.webp)](images/global.webp)

<a name="healthdata"></a>

## Độ phủ dữ liệu

[Mở trên localhost](http://127.0.0.1:8787/#p=healthdata) · [Đầu chương](#top-1)

1. Chọn kho, thị trường, phạm vi và cửa sổ **7**, **30** hoặc **90 ngày**.
2. Kiểm tra số ngày có dữ liệu. Nhiều bản cập nhật cùng ngày chỉ đóng góp một ngày. Mục tiêu tham khảo 28/30 ngày phù hợp với bảng được đặt lịch hằng ngày.
3. Mở **Xem bảng** tại từng mốc. Phân biệt ngày chưa có nhật ký, ngày chưa đến hạn và ngày thu thập lỗi. Dùng nút thử lại khi hệ thống cho phép. Với Apple, có thể nhập tệp nguồn đúng phạm vi.

[![Số ngày có bảng trong 7, 30 và 90 ngày, kèm nhật ký lịch](images/healthdata.webp)](images/healthdata.webp)

<a name="admin"></a>

## Nguồn & vận hành

[Mở trên localhost](http://127.0.0.1:8787/#p=admin) · [Đầu chương](#top-1)

Chọn kho, quốc gia, loại bảng và danh mục trước khi đổi lịch. Bấm **Thêm vào lịch** hoặc **Dừng quét bảng này**. Đặt **Chu kỳ quét** mỗi 1, 2 hoặc 7 ngày. Dừng lịch giữ lại lịch sử.

- **Lấy bảng hiện tại** dùng cho phạm vi đang chọn. Xem **Lượt chạy** để biết nguồn có phản hồi hay không.
- Nếu App Store gặp lỗi, chọn **Mở nguồn Apple**, lưu JSON gốc nếu tải được, rồi **Chọn tệp JSON** ngay trong phạm vi đó. Giữ nguyên mã và ngày nguồn. Nếu tệp chứa dữ liệu hôm trước, kiểm tra tại ngày hôm trước.
- Để tắt toàn bộ lịch của máy, dùng [Máy Mac](06-van-hanh.md#factory-local). Đổi lịch của một bảng chỉ tác động đến bảng đó.

[![Lịch từng bảng, chu kỳ và chức năng nhập tệp Apple RSS](images/admin.webp)](images/admin.webp)

<a name="mobile"></a>

## Mở trên màn hình hẹp

Bấm biểu tượng ba gạch để mở thanh điều hướng. Có thể cuộn ngang trong bảng để xem các cột phía phải. Đây là minh họa trình duyệt hẹp. Địa chỉ `127.0.0.1` chỉ mở trên thiết bị đang chạy máy chủ. Muốn xem từ điện thoại, dùng địa chỉ Site riêng tư mà tài khoản của anh chị có quyền truy cập.

<a href="images/mobile.webp"><img src="images/mobile.webp" alt="Bảng xếp hạng ở chiều rộng 390 pixel với nút menu góc trên trái" width="300"></a>

---

[← Khởi động](../README.md#khoi-dong) · [Mục lục](README.md) · [Ứng dụng, đối thủ và ASO →](02-doi-thu.md)
