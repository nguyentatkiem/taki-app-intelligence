<a name="top-2"></a>

[← TAKI App Intelligence](../README.md) · [Mục lục 33 màn hình](README.md)

# 02 · Ứng dụng, đối thủ và ASO

Bắt đầu từ một mã app cụ thể. Tên hiển thị có thể thay đổi theo quốc gia hoặc trùng với sản phẩm khác. Trong ví dụ này, CapCut có mã App Store `1500855883` và mã Google Play `com.lemon.lvoverseas`. Hãy kiểm tra lại trang chính thức nếu dùng cho báo cáo mới.

[Tìm trên cửa hàng](#discover) · [Hồ sơ ứng dụng](#apps) · [Hồ sơ đối thủ](#rivals) · [So sánh đối thủ](#compare) · [Nhà phát hành](#publishers) · [Theo dõi studio](#studio) · [Hồ sơ hai cửa hàng](#products) · [Theo dõi & cảnh báo](#watches) · [Từ khóa ASO](#keywords) · [Chiến dịch từ khóa](#aso)

---

<a name="discover"></a>

## Tìm trên cửa hàng

[Mở trên localhost](http://127.0.0.1:8787/#p=discover) · [Đầu chương](#top-2)

Chọn kho và quốc gia, nhập tên, bấm **Tìm trên App Store** hoặc nút tương ứng của Google Play. Cần mạng để tìm app chưa nằm trong dữ liệu đã lưu.

Kiểm tra nhà phát hành và mã app trước khi mở hồ sơ. Vị trí trong kết quả tìm kiếm và vị trí trong bảng xếp hạng trả lời hai câu hỏi khác nhau. Một app xuất hiện đầu tiên khi tìm tên vẫn có thể nằm ngoài Top 100 miễn phí.

[![Tìm CapCut trực tiếp trên App Store tại Việt Nam](images/discover.webp)](images/discover.webp)

<a name="apps"></a>

## Hồ sơ ứng dụng

[Mở trên localhost](http://127.0.0.1:8787/#p=apps) · [Đầu chương](#top-2)

1. Bấm tên ứng dụng trong bảng hoặc chọn app từ danh sách ở đầu hồ sơ.
2. Đối chiếu mã với **Mở trang trên App Store** hoặc Google Play. Kiểm tra **Lịch sử thứ hạng** và độ sâu tại từng ngày.
3. Trong bảng hiện diện quốc tế, kiểm tra **Ngày bảng** rồi chọn **Mở hồ sơ** ở quốc gia cần nghiên cứu. **Xem ảnh cửa hàng** tải ảnh công khai nếu nguồn cung cấp.
4. Chọn **Phân tích đối thủ** để xem chi tiết, **Chấm điểm** để sàng lọc hoặc **Tạo cơ hội** để giao một phép thử.

[![Hồ sơ CapCut cùng thứ hạng tại các nước và ngày quan sát](images/apps.webp)](images/apps.webp)

<a name="rivals"></a>

## Hồ sơ đối thủ

[Mở trên localhost](http://127.0.0.1:8787/#p=rivals) · [Đầu chương](#top-2)

Chọn **Lấy hồ sơ**. Nếu kho không trả đủ trường, kiểm tra thông báo nguồn và thời điểm lưu gần nhất. Có thể mở **Nhập hồ sơ từ tệp** với JSON đúng ngày, quốc gia, kho và mã ứng dụng. Xem [công cụ lấy hồ sơ công khai](../scripts/public_profile.py).

| Mục | Việc cần kiểm tra |
|---|---|
| Tổng quan | Giá tải, dấu hiệu mua trong app, quảng cáo hoặc đăng ký. Thiếu giá không đồng nghĩa miễn phí. |
| Phiên bản | Ngày phát hành, nội dung thay đổi và các lần lưu. Cần ít nhất hai mốc để thấy thay đổi. |
| Ảnh | Thứ tự, kích thước và hướng ảnh do cửa hàng cung cấp. Tối đa 12 ảnh giới thiệu. |
| So sánh & ASO | Chọn app cùng tác vụ, so các từ khóa đã quét và đối chiếu ngày. |
| Tạo khác biệt | Đọc lý do, kiểm tra nhận xét rồi chuyển đề xuất thành giả thuyết. |

**Theo dõi hồ sơ** ghi nhận thay đổi trang cửa hàng khi lịch hoạt động. **Tải .md** xuất bản phân tích. Nếu chỉ cần cảnh báo biến động thứ hạng, dùng [Theo dõi & cảnh báo](#watches).

[![Các thẻ phiên bản, hình ảnh, so sánh ASO và hướng khác biệt](images/rivals.webp)](images/rivals.webp)

<a name="compare"></a>

## So sánh đối thủ

[Mở trên localhost](http://127.0.0.1:8787/#p=compare) · [Đầu chương](#top-2)

Chọn các ô ở **Bảng xếp hạng → So sánh**. Trong màn hình so sánh, dùng **Thêm đối thủ…** để lập nhóm tối đa năm app và dấu **×** để loại một app. Khi chưa chọn nhóm, ứng dụng có thể lấy hai dòng đầu làm ví dụ.

Giữ nguyên phạm vi, xem **Hạng hiện tại**, **Hạng hôm trước** và các ngày có dữ liệu. Nếu hai app đổi vị trí, mở **Hồ sơ đối thủ** của từng app để kiểm tra phiên bản và bằng chứng. Việc đổi hạng cùng lúc với bản cập nhật chưa chứng minh quan hệ nhân quả.

[![Hai ứng dụng cùng bảng với hạng từng ngày và nút thêm đối thủ](images/compare.webp)](images/compare.webp)

<a name="publishers"></a>

## Nhà phát hành

[Mở trên localhost](http://127.0.0.1:8787/#p=publishers) · [Đầu chương](#top-2)

Chọn tên nhà phát hành để lọc các ứng dụng của họ trong bảng hiện tại. Đọc số app và vị trí tốt nhất. Con số này phụ thuộc phạm vi đang chọn. Để theo dõi cả danh mục do kho cung cấp, chuyển sang [Theo dõi studio](#studio).

[![Nhóm ứng dụng theo tên nhà phát hành trong bảng đang chọn](images/publishers.webp)](images/publishers.webp)

<a name="studio"></a>

## Theo dõi studio

[Mở trên localhost](http://127.0.0.1:8787/#p=studio) · [Đầu chương](#top-2)

1. Chọn kho, quốc gia, nhập mã app rồi bấm **Tra nhà phát hành**. Kiểm tra tên và trang gốc. Danh sách app được cửa hàng gợi ý có thể thuộc các nhà phát hành khác.
2. Bấm **Theo dõi nhà phát hành**. Lần quét đầu tạo mốc. Bấm **Quét danh mục** ở lần sau và xem **App mới quan sát trong danh mục**.
3. Kiểm tra ngày phát hành nếu có. Một app mới xuất hiện trong lần quét có thể đã phát hành từ trước.
4. Chỉ chọn Telegram, Slack hoặc Discord khi máy chủ đã kết nối đúng kênh và người quản lý đồng ý nhận tin. Bấm **Lưu kênh nhận tin**. Dùng **Dừng theo dõi** để ngừng cập nhật studio đó.

[![Tra nhà phát hành bằng mã app, chọn kênh và quét danh mục](images/studio.webp)](images/studio.webp)

<a name="products"></a>

## Hồ sơ hai cửa hàng

[Mở trên localhost](http://127.0.0.1:8787/#p=products) · [Đầu chương](#top-2)

Tại **Hồ sơ hai cửa hàng**, bấm **Đối chiếu** trên một cặp gợi ý hoặc chọn hai mã thủ công. Mở cả hai trang cửa hàng. Kiểm tra website, nhà phát hành và chức năng chính. Chỉ xác nhận khi có đủ căn cứ, nhất là khi tên app phổ biến.

Nhập **Tên chung của sản phẩm**, **Căn cứ đối chiếu** và xác nhận. Dùng trường thị trường thứ hai khi cần. Hệ thống vẫn hiển thị riêng thứ hạng, giá, phiên bản và nhận xét từng kho. Nếu ghép sai, mở **Gỡ liên kết** và xác nhận lại.

[![Đối chiếu CapCut giữa App Store và Google Play sau khi ghép mã](images/products.webp)](images/products.webp)

<a name="watches"></a>

## Theo dõi & cảnh báo

[Mở trên localhost](http://127.0.0.1:8787/#p=watches) · [Đầu chương](#top-2)

Bấm **Theo dõi** từ bảng hoặc hồ sơ. Quay lại **Theo dõi & cảnh báo**, bấm số bậc để đổi ngưỡng từ 1 đến 100. Ví dụ, đặt 10 bậc để theo dõi biến động từ hạng 35 đến 24. Ngưỡng đo số bậc thay đổi, không phải mục tiêu vào Top 10.

Kiểm tra **Cảnh báo trong ngày** sau khi có hai bảng liền ngày cùng nguồn. Nếu thấy **Ngoài bảng**, hãy mở ngày gần nhất từng có app để xem lại. Bấm **Bỏ theo dõi** khi hết nhu cầu.

[![Danh sách app theo dõi với ngưỡng biến động riêng cho từng app](images/watches.webp)](images/watches.webp)

<a name="keywords"></a>

## Từ khóa ASO

[Mở trên localhost](http://127.0.0.1:8787/#p=keywords) · [Đầu chương](#top-2)

Chọn app, nhập một cụm từ người dùng có thể gõ rồi bấm **Quét từ khóa**. Chọn lại từ đã lưu để xem thời điểm quét và thứ tự kết quả. Trong ví dụ minh họa, app đứng thứ tư với cụm “chỉnh sửa video”. Đây là thứ tự quan sát trong mẫu tìm kiếm, chưa tách được quảng cáo và kết quả tự nhiên.

[![Ví dụ tra vị trí tìm kiếm của một app theo cụm từ chỉnh sửa video](images/keywords.webp)](images/keywords.webp)

<a name="aso"></a>

## Chiến dịch từ khóa

[Mở trên localhost](http://127.0.0.1:8787/#p=aso) · [Đầu chương](#top-2)

1. Bấm **Tạo nhóm theo dõi**, đặt tên, chọn kho, điền mã app chính, đối thủ, thị trường và từ khóa. Ví dụ, nhóm dựng video dùng “chỉnh sửa video”, “tạo phụ đề” và “ghép nhạc”.
2. Lưu nhóm và chọn khoảng **7**, **30** hoặc **90 ngày**. Bấm **Quét từ khóa này** để lấy một mốc. Đọc số từ khóa đã quét và hồ sơ đã ghi ở đầu trang.
3. Mở **Lịch sử theo từ khóa** và cột đối thủ vượt lên. Cụm từ gợi ý từ tên đối thủ cần được quét để kiểm tra. Điểm gợi ý không đo lượng tìm kiếm thực.
4. Bấm **Lấy mốc trang hôm nay** để theo dõi sửa đổi. Muốn so trước và sau, cần hai bản trang có thay đổi cùng những ngày quét từ khóa ở cả hai phía.

Nếu gặp giới hạn lượt, xem thời điểm có thể thử lại. Không bấm quét liên tiếp. Xem [xử lý lỗi nguồn](06-van-hanh.md#su-co).

[![Nhóm từ khóa mẫu và các cột so vị trí với hai đối thủ](images/aso.webp)](images/aso.webp)

---

[← Bảng xếp hạng và thị trường](01-thi-truong.md) · [Mục lục](README.md) · [Cơ hội và hiệu quả kinh doanh →](03-co-hoi.md)
