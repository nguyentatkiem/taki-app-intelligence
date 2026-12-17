<a name="top-4"></a>

[← TAKI App Intelligence](../README.md) · [Mục lục 33 màn hình](README.md)

# 04 · Kiểm chứng sản phẩm

Mục tiêu của chương này là kiểm tra một nhu cầu cụ thể. Ví dụ xuyên suốt là chủ shop có muốn tạo ba đoạn mở đầu khác nhau cho cùng một video bán hàng hay không. Nhận xét và kết quả thử dưới đây là dữ liệu giả lập.

[Phân tích đánh giá](#reviews) · [Duyệt nhận xét](#reviewaudit) · [Kiểm chứng nhu cầu](#validation) · [Cơ hội sản phẩm](#opportunities) · [Kết quả thử MVP](#experiments)

---

<a name="reviews"></a>

## Phân tích đánh giá

[Mở trên localhost](http://127.0.0.1:8787/#p=reviews) · [Đầu chương](#top-4)

1. Chọn kho, quốc gia và app. Ví dụ **Google Play → Việt Nam → CapCut**. Bấm **Lấy nhận xét** nếu chưa có mẫu. Kiểm tra thời điểm thu, cỡ mẫu và số nhận xét 1–2 sao.
2. Đọc phần chữ bên dưới từng nhãn. “Xuất video chậm” là phản ánh hiệu năng. “Tôi muốn lưu nhiều phiên bản” là gợi ý về chức năng. Hai câu dẫn đến hai phép thử khác nhau.
3. Nếu app thuộc bảng và có nhóm phản ánh phù hợp, chọn **Soạn phiếu từ nhận xét**. Sửa giả thuyết và tiêu chí trước khi giao việc.

Bộ thu quan sát tối đa 50 nhận xét gần nhất mỗi lần theo nguồn. Cỡ mẫu nhỏ hoặc thiếu nhận xét không đủ để kết luận về toàn bộ khách hàng.

[![Nhận xét mẫu về biên tập video, số sao và chủ đề tự động](images/reviews.webp)](images/reviews.webp)

<a name="reviewaudit"></a>

## Duyệt nhận xét

[Mở trên localhost](http://127.0.0.1:8787/#p=reviewaudit) · [Đầu chương](#top-4)

Lọc theo ý tưởng → **Chờ duyệt** → **Duyệt**. Đọc nguyên văn và đưa ra hai nhận định riêng.

- **Chủ đề** trả lời người dùng đang gặp vấn đề nào, chẳng hạn hiệu năng, đăng nhập hoặc thanh toán.
- **Liên quan đến tác vụ** trả lời nhận xét đó có giúp kiểm chứng ý tưởng đang xem hay không. Ví dụ lỗi đăng nhập có thể được phân loại đúng nhưng không giúp xác nhận nhu cầu tạo ba đoạn mở đầu.

Lưu quyết định, xem lại ở **Đã duyệt** hoặc **Có sửa dự đoán**. Tỷ lệ trùng nhãn chỉ có ý nghĩa với phần đã duyệt. Kiểm tra lại nếu nội dung nguồn đã thay đổi.

[![Danh sách mẫu 1–2 sao với nhãn máy, mức liên quan và nút Duyệt](images/reviewaudit.webp)](images/reviewaudit.webp)

<a name="validation"></a>

## Kiểm chứng nhu cầu

[Mở trên localhost](http://127.0.0.1:8787/#p=validation) · [Đầu chương](#top-4)

| Thẻ | Thao tác |
|---|---|
| 3 ý tưởng tuần này | Đọc nhóm khách hàng và phép thử. Chọn **Mở bản in 3 phiếu** để họp đội sản phẩm. |
| Phiếu quyết định | Đọc hai điểm, mở chủ đề và mẫu câu. Xem số ứng dụng, số nhà phát hành và nội dung đã duyệt. |
| Giá và mô hình | So giá cùng app, kho và thị trường. Muốn nói giá thay đổi cần có ít nhất hai mốc đọc được. |
| Hàng chờ | Xem lần thu cuối và trạng thái nguồn giá hoặc nhận xét. Chờ khi nguồn đang giới hạn. |

**Điểm thị trường** phản ánh sức mạnh của nhóm ứng dụng tham chiếu. **Điểm bằng chứng** đo mức hỗ trợ cho tác vụ sản phẩm đang đề xuất. Điểm thị trường cao và bằng chứng bằng 0 là lý do nên đi phỏng vấn trước khi lập kế hoạch phát triển.

Ví dụ, mời năm chủ shop kể lần gần nhất phải làm lại video. Ghi cách họ làm, thời gian, chi phí và điều họ đã trả tiền để giải quyết. Chỉ sau đó mới cho dùng bản mẫu. Khi đọc số mẫu, lưu ý màn hình này dùng lượt thu gần nhất trong 30 ngày của từng app và các nhận xét có ngày viết trong 180 ngày.

[![Ba ý tưởng của tuần với hai điểm độc lập và phép thử đầu tiên](images/validation.webp)](images/validation.webp)

<a name="opportunities"></a>

## Cơ hội sản phẩm

[Mở trên localhost](http://127.0.0.1:8787/#p=opportunities) · [Đầu chương](#top-4)

Từ **Hồ sơ ứng dụng**, chọn **Tạo cơ hội**. Nhấn **Xem bằng chứng gốc** để kiểm tra đúng bảng. Điền một hồ sơ có thể giao được như sau.

| Trường | Ví dụ thực hành |
|---|---|
| Tên | Ba mở đầu cho một video bán hàng |
| Giả thuyết | Chủ shop có thể tự tạo ba biến thể trong năm phút. |
| Người phụ trách và hạn | Nhóm sản phẩm, ngày 24/12/2026 |
| Cách đo | Ít nhất bốn trong năm người xuất được cả ba bản mà không cần trợ giúp. |
| Điều kiện dừng | Dừng nếu dưới hai người hoàn tất. Các trường hợp ở giữa cần sửa rồi thử lại. |

Mở **Cơ hội sản phẩm → Mở hồ sơ** để cập nhật trạng thái. Khi đóng hồ sơ, ghi kết luận. Nếu hệ thống báo bản ghi đã đổi, tải lại và đọc thay đổi trước khi lưu.

[![Hồ sơ đang kiểm chứng, người phụ trách, hạn và nút mở lại](images/opportunities.webp)](images/opportunities.webp)

<a name="experiments"></a>

## Kết quả thử MVP

[Mở trên localhost](http://127.0.0.1:8787/#p=experiments) · [Đầu chương](#top-4)

**MVP** là phiên bản tối thiểu đủ để thử một giả thuyết. Hồ sơ cơ hội dùng để giao việc. Màn hình này dùng để lưu kết quả định lượng theo phiếu ý tưởng.

1. Chọn **Ngày phiếu → Áp dụng**. Đối chiếu tên trong **Ý tưởng** rồi bấm **Bắt đầu phép thử**. Nếu không có tên cần tìm, đổi ngày hoặc quay lại phiếu gốc. Đặc biệt kiểm tra tên khi mở từ AI App Factory V3.0.
2. Nhập người phụ trách, ngày bắt đầu và giả thuyết. Bộ điểm ban đầu được chốt để có thể so lại sau khi đã thu thêm dữ liệu.
3. Khi kết thúc, điền ngày, cỡ mẫu, số người tự hoàn thành, số người thực trả tiền, căn cứ và quyết định. Kiểm tra kỹ trước khi bấm **Ghi kết quả** vì kết quả đã ghi được giữ nguyên.
4. Mở **Nhật ký thử nghiệm → Xem phiếu đã chốt** để đối chiếu. Với đợt thử mới, tạo bản ghi mới.

Trong ảnh, 10 người tham gia, 7 người tự hoàn thành và 2 người trả tiền. Tỷ lệ tương ứng là 70% và 20% trên toàn mẫu. Đừng chia 2 cho 7 nếu chỉ số cần báo cáo là tỷ lệ trả tiền trên tổng số người tham gia.

[![Bảng thử nghiệm có số người tham gia, hoàn thành và trả tiền](images/experiments.webp)](images/experiments.webp)

---

[← Cơ hội và hiệu quả kinh doanh](03-co-hoi.md) · [Mục lục](README.md) · [AI App Factory và AI App Builder →](05-tao-san-pham.md)
