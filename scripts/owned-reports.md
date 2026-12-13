# App của tôi

Mở **App của tôi** và chọn **Nhập báo cáo nhà phát hành**. Dữ liệu của tài khoản nằm trong cơ sở dữ liệu riêng của bản chạy TAKI. Chỉ vận hành chức năng này trên Site riêng tư hoặc máy cá nhân. Giao diện nhận tệp tổng hợp. Từng đồng tiền, lượt cài trên thiết bị và lượt cài theo người dùng có đơn vị riêng. Hạng đối chiếu dùng bảng Top miễn phí, tổng hợp, cùng ngày và thị trường.

## Hai báo cáo hỗ trợ

| Nguồn | Tệp | Chỉ số |
| --- | --- | --- |
| Apple Sales and Trends | Summary Sales **Daily**, TSV hoặc TSV.GZ, tên thường bắt đầu bằng S_D_. Dùng đúng Vendor Number của báo cáo. | Đơn vị app thuần từ dòng loại 1, 1F, 1T, 1E, 1EP, 1EU. Khoản thu theo đồng tiền gốc bằng Units × Developer Proceeds, gồm cả dòng trả lại. Gộp IAP theo SKU của app mẹ. Khi ngày đó chỉ có IAP, dashboard hiển thị SKU và có thể thiếu Apple ID để ghép hạng. |
| Google Play Console | Monthly reports → Statistics → Installs → Country. Giữ nguyên CSV UTF-16 hoặc UTF-8. | Cài/gỡ theo người dùng và thiết bị, cập nhật và thiết bị đang hoạt động có cài app, tùy cột nguồn. Chỉ số tồn tại một thời điểm hiển thị riêng theo ngày. |

Nhập báo cáo **nguyên kỳ**, tối đa 1,15 triệu ký tự sau giải nén. Mỗi lần nhập thay số liệu của cùng Vendor + ngày (Apple) hoặc package + tháng (Play) trong một giao dịch. Tệp chỉ chứa riêng một số quốc gia hay một app từ báo cáo Apple có thể làm mất các dòng trước đó của kỳ này. Trường bỏ trống không tạo điểm 0. Ngày dùng lịch do cửa hàng ghi trong báo cáo. Tổng doanh thu của các đối thủ, retention theo cohort, quyết toán trả tiền về ngân hàng và doanh thu Google Play thuộc các tập dữ liệu khác.

## Kết nối chạy tự động trên máy thu thập

Chạy trên máy hoặc CI tin cậy có quyền đọc báo cáo. Thiết lập biến bằng secret store của hệ thống. Khóa riêng, service-account JSON và token chỉ nằm ở máy chạy bộ thu thập.

- Apple cần team API key có quyền đọc Sales and Trends của vendor, Issuer ID, Key ID và tệp .p8. Cài `python -m pip install 'PyJWT[crypto]'`. Đặt `ASC_ISSUER_ID`, `ASC_KEY_ID`, `ASC_PRIVATE_KEY_FILE` (đường dẫn) và `ASC_VENDOR_NUMBER`. Có thể dùng JWT tạm `ASC_ACCESS_TOKEN` thay ba thông số ký JWT. [API Sales Reports](https://developer.apple.com/documentation/appstoreconnectapi/get-v1-salesreports) · [Trường Summary Sales](https://developer.apple.com/help/app-store-connect/reference/reporting/summary-sales-report/) · [Product type identifiers](https://developer.apple.com/help/app-store-connect/reference/reporting/product-type-identifiers/)
- Google cần tài khoản được cấp quyền xem báo cáo thống kê cần thiết trong Play Console. Lấy tên bucket trên trang Download reports. Đặt `PLAY_REPORT_BUCKET` dạng `pubsite_prod_rev_…` và `PLAY_PACKAGES` là danh sách package phân cách bằng dấu phẩy. Cài `python -m pip install google-auth requests`, cấu hình Application Default Credentials (ưu tiên thông tin xác thực gắn với workload) hoặc đặt đường dẫn service account vào `GOOGLE_APPLICATION_CREDENTIALS`. Với token ngắn hạn có thể đặt `PLAY_ACCESS_TOKEN`. [Hướng dẫn Play Console và danh mục cột CSV](https://support.google.com/googleplay/android-developer/answer/6135870) · [Application Default Credentials](https://cloud.google.com/docs/authentication/provide-credentials-adc)
- Đặt `TAKI_SITE_ACCESS` trên máy thu thập hoặc nhập giá trị trong lời nhắc ẩn khi chạy tương tác với Site riêng tư. Trên máy cục bộ có thể dùng `--origin http://127.0.0.1:8787` và bỏ token. Địa chỉ Site phải thuộc bản triển khai TAKI của mình.

```sh
python3 scripts/owned_reports.py --origin https://YOUR-PRIVATE-SITE
```

`--day YYYY-MM-DD` chọn ngày để nạp lại. Mặc định lấy ngày UTC hôm qua và hai ngày liền trước từ Apple. Với Play, mỗi lần chạy lấy bản mới nhất của tháng, trong bảy ngày đầu tháng lấy thêm tháng trước. Phản hồi 404 từ nhà cung cấp được ghi nhận là kỳ chưa khả dụng. Có thể chạy cùng bộ thu thập hằng ngày khi đã đặt các biến trên chính máy chạy. Thiếu cấu hình cả hai nguồn thì bỏ qua. Khi cần truy nguồn, xem **Các kỳ nhập gần nhất** và đối soát ngày, thị trường, tiền tệ trong tệp đã tải.
