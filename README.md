# TAKI App Intelligence 3.0

**Theo dõi thứ hạng trên App Store và Google Play, tìm cơ hội sản phẩm và kiểm chứng nhu cầu trước khi viết code.**

[Chạy trên máy](#khoi-dong) · [Tra cứu 33 màn hình](docs/README.md) · [Thực hành với CapCut](#thuc-hanh) · [Sao lưu và xử lý lỗi](docs/06-van-hanh.md#su-co) · [Tài liệu kỹ thuật](#ky-thuat)

[![AI App Factory mở ý tưởng TAKI Cắt Đơn, hiển thị điểm, ước tính ngày công và các ứng dụng tham chiếu](docs/images/factory.webp)](docs/05-tao-san-pham.md#factory)

*Ảnh chụp bản localhost V3.0 trong môi trường thực hành. Xếp hạng là các mốc lịch sử. Dữ liệu thử nghiệm, nhận xét, chi phí và doanh thu trong hướng dẫn dùng để minh họa.*

## Anh chị muốn làm gì?

| Mục tiêu | Hướng dẫn có ảnh | Kết quả nhận được |
|---|---|---|
| Xem app nào lên hạng ở Việt Nam | [01 · Bảng xếp hạng và thị trường](docs/01-thi-truong.md) | Bảng lọc theo kho, quốc gia, ngày và danh mục |
| So sánh đối thủ, tìm từ khóa | [02 · Ứng dụng, đối thủ và ASO](docs/02-doi-thu.md) | Lịch sử hạng, thay đổi trang ứng dụng và ngưỡng cảnh báo |
| Tìm ngách, kiểm tra khả năng kiếm tiền | [03 · Cơ hội và hiệu quả kinh doanh](docs/03-co-hoi.md) | Top 100 quốc tế, tín hiệu thương mại và kịch bản chi phí |
| Phân tích nhận xét và đo nhu cầu | [04 · Kiểm chứng sản phẩm](docs/04-kiem-chung.md) | Phiếu bằng chứng và tỷ lệ hoàn thành, trả tiền |
| Chuyển ý tưởng thành dự án | [05 · AI App Factory và AI App Builder](docs/05-tao-san-pham.md) | Đặc tả 13 tệp hoặc bộ bàn giao Codex 16 tệp |
| Hỏi trợ lý, lập bản tin, giữ dữ liệu | [06 · Báo cáo và vận hành](docs/06-van-hanh.md) | Markdown, CSV, bản in, dữ liệu đồng bộ và bản sao SQLite |

<a name="khoi-dong"></a>

## Chạy lần đầu

Nếu đang đọc bản ZIP tải từ ứng dụng, mở [sổ tay có ảnh trên GitHub](https://github.com/nguyentatkiem/taki-app-intelligence/tree/main/docs) bằng tài khoản có quyền vào kho mã. Thư mục ảnh chỉ có trong bản lấy từ GitHub.

### Đã có gói Mac Apple Silicon

Giải nén, mở ứng dụng **TAKI App Intelligence** trên macOS 13.5 trở lên rồi đợi trình duyệt mở đúng cổng. Gói Mac đã có Node.js. Hướng dẫn [sao lưu và chuyển phiên bản](docs/06-van-hanh.md#factory-local) dành cho người đang dùng bản cũ.

### Chạy từ GitHub

Cần Git, Node.js từ **22.13** và Python 3. Dùng tài khoản đã được cấp quyền vào repo. Không cần cài thêm thư viện npm.

```bash
git clone https://github.com/nguyentatkiem/taki-app-intelligence.git
cd taki-app-intelligence
npm run build
npm test
TAKI_DISABLE_TIMER=1 npm start
```

Mở [localhost](http://127.0.0.1:8787/) hoặc [bản mẫu ngoại tuyến](http://127.0.0.1:8787/demo). Lệnh trên tắt bộ hẹn giờ cho lần chạy thử này. Muốn dùng lịch đã lưu, dừng bằng `Ctrl+C` rồi chạy `npm start` trong cùng thư mục. Lịch có thể chạy bù khi mở máy chủ.

> **Repo mới chưa có lịch sử riêng của anh chị.** Chọn **Bảng xếp hạng → App Store → Việt Nam → Miễn phí → Tổng hợp → Lấy bảng từ App Store**. Làm tương tự cho Google Play. Xem [ảnh lần đầu mở](docs/01-thi-truong.md#first) nếu bảng chưa có dữ liệu.

<a name="thuc-hanh"></a>

## Thực hành với CapCut

1. Mở [Bảng xếp hạng](docs/01-thi-truong.md#charts), tìm `CapCut`. Nếu app nằm ngoài bảng, dùng [Tìm trên cửa hàng](docs/02-doi-thu.md#discover).
2. Chọn [Hồ sơ ứng dụng](docs/02-doi-thu.md#apps). Kiểm tra mã ứng dụng và ngày quan sát trước khi đọc biến động.
3. Vào [Phân tích đánh giá](docs/04-kiem-chung.md#reviews), lọc nhận xét điểm thấp. Kiểm tra xem người viết có thực sự nhắc đến việc tạo nhiều phiên bản video hay không.
4. Mở [AI App Factory](docs/05-tao-san-pham.md#factory), chọn **Dựng video ngắn** nếu ngách xuất hiện. Thử cho năm chủ shop tạo ba đoạn mở đầu từ một video trong năm phút.
5. Ghi số người tự hoàn thành và số người thực trả tiền ở [Kết quả thử MVP](docs/04-kiem-chung.md#experiments). Khi đủ căn cứ, [xuất bộ bàn giao](docs/05-tao-san-pham.md#factory-zip).

| [Theo dõi thứ hạng](docs/01-thi-truong.md#charts) | [Đọc tín hiệu thương mại](docs/03-co-hoi.md#money) |
|---|---|
| [![Bảng hạng và hai cột so sánh với ngày trước](docs/images/charts.webp)](docs/01-thi-truong.md#charts) | [![Màn hình sàng lọc ý tưởng theo tín hiệu thương mại](docs/images/money.webp)](docs/03-co-hoi.md#money) |
| [Kiểm tra nhu cầu](docs/04-kiem-chung.md#validation) | [Bàn giao đặc tả](docs/05-tao-san-pham.md#builder-pack) |
| [![Ba phiếu ưu tiên thử trong tuần](docs/images/validation.webp)](docs/04-kiem-chung.md#validation) | [![Nội dung đặc tả, bản mẫu và nút tải ZIP](docs/images/builder-pack.webp)](docs/05-tao-san-pham.md#builder-pack) |

## Đọc đúng số liệu

- Chỉ so sánh hai mốc cùng kho, nước, loại bảng, danh mục và nguồn. Biến động ngày cần hai ngày liền kề theo giờ Việt Nam. Dấu **—** có nghĩa là thiếu căn cứ tính.
- **Top doanh thu** là thứ hạng. Muốn có số tiền, xem [ước tính có mốc tham chiếu](docs/05-tao-san-pham.md#factory-forecast) hoặc [báo cáo của chính mình](docs/03-co-hoi.md#owned).
- Mặc định có 32 thị trường, tối đa 100 vị trí App Store và 200 vị trí Google Play. Một số báo cáo chỉ xét Top 100 mỗi bảng. [Độ phủ dữ liệu](docs/01-thi-truong.md#healthdata) cho biết số ngày quan sát được.
- Có thể dùng quy tắc tích hợp mà không cần khóa AI. Kết nối dịch vụ ngoài là tùy chọn, có thể tốn phí. Không đưa khóa, tệp SQLite hay báo cáo kinh doanh lên Git.

**Phiên bản tài liệu.** Ảnh được chụp trên V3.0. [Bản vá 3.0.1](https://github.com/nguyentatkiem/taki-app-intelligence/commit/b6ec9a2bb7e2f3ce486d1c0976279b6a30cd7226) bổ sung kiểm tra ngày lịch sử, thứ tự bản cập nhật, dữ liệu nhập và lựa chọn ý tưởng MVP. [Xem các lưu ý khi đối chiếu](docs/06-van-hanh.md#phien-ban).

<a name="ky-thuat"></a>

## Tài liệu kỹ thuật

[Tra cứu theo màn hình trên GitHub](https://github.com/nguyentatkiem/taki-app-intelligence/tree/main/docs) · [Nhập báo cáo nhà phát hành](scripts/owned-reports.md) · [Mã nguồn bộ thu thập](scripts/daily.py)

<details>
<summary><strong>Mở tài liệu chi tiết theo phiên bản, công thức chấm điểm, API, triển khai và nguồn tham khảo</strong></summary>

## V3.0 · AI App Factory

Mở trang chính hoặc `/#p=factory`. Chọn quốc gia và ngày. Bản cài Mac Apple Silicon chạy với macOS 13.5 trở lên và có sẵn Node.js 24.24.0. Mở ứng dụng để sao chép vào thư mục Applications cá nhân và mở trình duyệt. Dữ liệu riêng của bản Mac nằm trong `~/Library/Application Support/TAKI App Intelligence/3.0/`. Nếu 8787 bận, ứng dụng tự chọn cổng trống. Mở lại ứng dụng để truy cập đúng cổng. Vào Máy Mac và bấm Dừng máy chủ để thoát.

| Đợt | Thao tác | Kết quả |
|---|---|---|
| V2.6 | Mở Máy Mac, kiểm tra lịch, quét ngay, sao lưu hoặc xuất và nhập bảng ngày | Tự ghi dữ liệu vào SQLite, kiểm tra tệp và bỏ qua bảng đã có. |
| V2.7 | Chọn app trong Ước tính, khai báo mốc hoặc nhập báo cáo trong App của tôi | Kịch bản ngày gần nhất, tổng ngày có quan sát và 30 ngày quy đổi, kèm mã bảng và đối chiếu dữ liệu nhà cung cấp nếu có. |
| V2.8 | Xem App mới & tăng hạng, lọc quốc gia, danh mục, loại bảng | Kiểm tra ngày phát hành, biến động 1 và 7 ngày, nhà phát hành có nhiều sản phẩm cùng bảng, các vấn đề từ nhận xét. |
| V2.9 | Chọn một ngách, tra GitHub, kiểm tra repo, chọn nền tảng và đặt tên | Lưu ZIP có 16 tệp, gồm phạm vi, thiết kế, SQL, API, bản mẫu, tiêu chí kiểm thử, thư viện và chỉ dẫn cho Codex. |
| V3.0 | Lập bản tin CEO và xem lại ở Bản tin | Lưu tối đa 10 ý tưởng theo mã nội dung, đề xuất thử nghiệm, nguồn, app tham chiếu và repo. Xuất Markdown theo mức chi phí đang chọn. |

**Lịch localhost.** Khi máy chủ đang chạy, TAKI kiểm tra mỗi phút. Sau 04:30 giờ Việt Nam, lần mở đầu tiên trong ngày bù cho lượt bị lỡ. Trình tự gồm sao lưu, kiểm tra các bảng đến lịch, chiến dịch ASO, đối thủ, studio, phản hồi thương mại tại Việt Nam, bản tin và dự án mobile đầu tiên đủ căn cứ. Bảng đã lưu trong ngày được dùng lại. Nguồn từ chối hoặc giới hạn được ghi trong lịch sử. Lịch kết thúc sau mỗi lượt, có thể chạy lại thủ công. Lượt bị gián đoạn được kiểm tra lại khi mở máy chủ. Đặt `TAKI_DISABLE_TIMER=1` khi chạy máy thử. Tên mẫu, chi phí ngày công mặc định 1.500.000 đồng và kế hoạch thử là giả định có thể điều chỉnh. Báo cáo và bộ ZIP để người dùng xem xét trước khi triển khai dự án.

**Chuyển dữ liệu.** Khi chưa có hồ sơ 3.0, TAKI ưu tiên bản sao SQLite của thư mục 2.5, sau đó 1.9, gồm giao dịch đã ghi trong WAL. Bản sao được nâng lược đồ và bổ sung dữ liệu phát hành theo mã duy nhất. Dùng Xuất bảng và Nhập bảng để đồng bộ một ngày giữa hai bản localhost. Tệp JSON gồm bản gần nhất cho từng kho, quốc gia, loại bảng và danh mục. Chỉ nhập từ máy tin cậy. SHA-256 phát hiện lỗi tệp, nguồn tệp do người dùng xác nhận. Sao lưu đầy đủ gồm lịch sử và dữ liệu riêng. Giữ bảy bản tự động gần nhất cùng các bản thủ công. Muốn khôi phục, dừng máy chủ, chuyển tệp hiện tại cùng các tệp phụ `-wal` và `-shm` nếu có vào một thư mục dự phòng riêng, sao chép bản sao đã chọn thành `taki.sqlite`, mở lại TAKI.

**Ước tính.** Dùng một app độc lập cho mỗi dòng theo thứ tự `mã app,hạng,lượt tải bình quân ngày,doanh thu bình quân ngày`. Mốc phải cùng kho, quốc gia, loại bảng, danh mục, thời kỳ và đơn vị tiền. Bỏ trống chỉ số thiếu. Mỗi tham chiếu được quy đổi theo tỷ số hạng lũy thừa hệ số đã chọn. Khi dùng số liệu của mình, gộp theo trung vị từng app trước khi tính trung vị giữa các app. Dùng cùng nguồn trong 30 ngày tính đến ngày chọn. Tổng ngày quan sát chia số ngày có hạng và nhân 30 cho kịch bản tháng. Khoảng nhỏ nhất đến lớn nhất phản ánh độ phân tán nhóm mẫu. Khoảng tin cậy trung vị theo kiểm định dấu cần ít nhất 6 app độc lập đại diện, với giả định tỷ số hạng phù hợp. Nguồn Apple cung cấp số đơn vị và khoản thu của nhà phát triển. Google Play dùng lượt cài theo người dùng. Các mốc tự nhập và kết quả mô hình phải được kiểm chứng trước khi dùng cho dự báo.

**Phân tích và AI.** Điểm ưu tiên kết hợp 65% điểm ngách, 25% bằng chứng nhu cầu và 10% điểm thương mại. Ngày thiếu bảng cùng nguồn hiển thị dấu gạch ở cột biến động. Mới vào bảng và phát hành trong 30 ngày có bộ lọc riêng. Lượt nhận xét dùng mẫu mới nhất trong 30 ngày của từng app, ngày viết trong 180 ngày và khử trùng theo mã nhận xét. Để dùng AI cục bộ, mở Ollama, vào Máy Mac, tìm mô hình đã tải và chọn một mô hình. Chọn AI tại Bản tin hoặc bật xếp thứ tự trong lịch. Mô hình nhận các chủ đề, điểm và số tổng hợp, chỉ được chọn mã ý tưởng và phép thử có sẵn. Khi thiếu dịch vụ, dùng quy tắc và ghi rõ tình trạng.

**GitHub và Telegram.** Hệ thống có danh mục ngoại tuyến, tra cứu bổ sung qua API GitHub công khai và lưu kết quả 24 giờ. Trạng thái giấy phép là bước lọc theo SPDX. Đối chiếu LICENSE, NOTICE, phụ thuộc, tài sản, model và commit trước khi tái sử dụng. Tệp ZIP chứa liên kết cùng dữ liệu mô tả của thư viện. Tìm repo tự động và gửi Telegram là hai tùy chọn riêng. Trên Mac có thể lưu các khóa `TAKI_TELEGRAM_TOKEN`, `TAKI_TELEGRAM_CHAT_ID` hoặc `OPENAI_API_KEY`, `OPENAI_MODEL` trong tệp JSON cá nhân `integrations.json` cạnh cơ sở dữ liệu và mở lại. Bật gửi bản tin trong Máy Mac sau khi cấu hình. Một bản tin Telegram cho mỗi thị trường và ngày. Nếu mất xác nhận, hệ thống giữ chỗ để tránh gửi trùng.

**Đóng gói từ mã nguồn.** Chạy `npm run build` và `npm test` trước. Dùng Python, Pillow, Go, Inkscape, rcodesign và tệp chính thức `node-v24.24.0-darwin-arm64.tar.gz`. Chuẩn bị SQLite phát hành đã rà soát với các bảng công khai được chọn. Chạy `python3 scripts/mac/package.py --node node-v24.24.0-darwin-arm64.tar.gz --seed starter.sqlite --output TAKI_Mac.zip`. Lệnh đóng gói ký ad hoc và kiểm tra tài nguyên. Bản cài dành cho thử nghiệm nội bộ.

## Bắt đầu nhanh

Cần Node.js từ 22.13 và Python 3. Sau khi tải repo, chạy ba lệnh sau trong thư mục dự án. Không cần cài gói npm bên ngoài.

```sh
npm run build
npm test
npm start
```

Mở [ứng dụng cục bộ](http://127.0.0.1:8787/). Dữ liệu thật trên trang riêng tư không đi cùng repo. Dùng **Lấy bảng**, hoặc dùng `npm run collect` để lấy dữ liệu từ mạng. Có thể xem [giao diện mẫu](http://127.0.0.1:8787/demo) khi ngoại tuyến. Dữ liệu mẫu không dùng để kết luận về thị trường hiện tại.

## Kiểm chứng sản phẩm · V2.4 và V2.5

| Màn hình | Cách sử dụng |
| --- | --- |
| Độ phủ dữ liệu · `/#p=healthdata` | Chọn kho, quốc gia và loại bảng. Xem số ngày thực có nguồn trong 7, 30 hoặc 90 ngày, rồi mở từng ngày để đối chiếu mã bảng và nguồn. Mục tiêu thử nghiệm của bảng quét hằng ngày ở Việt Nam là 28/30 ngày. Những ngày trước khi có nhật ký lịch được ghi riêng. |
| Duyệt nhận xét · `/#p=reviewaudit` | Từ một phiếu ý tưởng, mở hàng chờ review 1–2 sao. Đọc câu gốc, sửa chủ đề, đánh dấu mức liên quan với tác vụ, nhập người duyệt và lý do. Xem lịch sử từng lần sửa cùng tỷ lệ đồng thuận về chủ đề và mức liên quan trên các mẫu đã duyệt. Kết luận được đưa vào phiếu, bản in và câu trả lời Agent. |
| Hồ sơ hai cửa hàng · `/#p=products` | Xem các cặp app có cùng tên trong hai bảng, đối chiếu trang cửa hàng, xác nhận cặp và ghi căn cứ. Mở cùng một hồ sơ để so ngày quan sát, hạng, giá và bằng chứng review giữa hai kho hay giữa hai thị trường. Mã chưa ghép vẫn hiện riêng và cặp đã ghép có thể gỡ. |
| Kết quả thử MVP · `/#p=experiments` | Mở thử nghiệm từ phiếu có ngày và thị trường. Bắt đầu thử sẽ lưu lại nội dung và điểm của toàn bộ bộ phiếu ngày đó. Khi kết thúc, nhập số tham gia, số tự hoàn thành, số thực trả tiền, bằng chứng và quyết định tiếp tục, chỉnh sửa hoặc dừng. Tổng lượt qua các phép thử có thể có cùng một người tham gia nhiều lần. |

Trình thu `scripts/daily.py` ghi các phạm vi đến hạn, kiểm tra ngày nguồn, xử lý những lượt có thể thu lại và báo các phạm vi còn thiếu. Đọc báo cáo thử nghiệm bằng công cụ MCP `mvp_results`, ví dụ “Trong 10 ý tưởng có điểm cao nhất ở Việt Nam, ý tưởng nào ghi nhận người đã trả tiền?”. Các số chưa đo để trống đến khi có kết quả thực.

### Nhóm theo dõi TAKI AI Photo Studio

Trên màn hình **Chiến dịch từ khóa**, chọn **TAKI AI Photo Studio · đối chiếu với Remini** và thị trường Việt Nam hoặc Hoa Kỳ. Remini là app tham chiếu. Ba đối thủ cùng kho là Pixelup, PicWish và EnhanceFox. Bộ 20 cụm gồm 10 tiếng Việt, 10 tiếng Anh, dùng chung ở hai thị trường. Mỗi ngày đủ dữ liệu có 40 mẫu từ khóa và 8 hồ sơ từ App Store. Mỗi chế độ xem có thể thiếu quan sát khi nguồn giới hạn lượt gọi.

Để tạo nhóm trên bản triển khai riêng và đọc lại biên nhận của lượt quét, dùng `python3 scripts/photo_campaign.py https://YOUR-PRIVATE-SITE --receipt /tmp/photo-campaign.json`. Cung cấp quyền dịch vụ khi được hỏi. Chạy lại dùng nhóm hiện có và các mẫu đã lưu trong ngày.

## Theo dõi chuyên sâu · V2.3

Mở nhóm **Theo dõi chuyên sâu** trong thanh điều hướng. Năm màn hình dùng chung cơ sở dữ liệu với bảng xếp hạng. Hệ thống bắt đầu ghi mốc mới khi có cấu hình theo dõi. Các truy vấn đã lưu đúng kho, thị trường và từ khóa có thể được dùng lại.

| Màn hình | Cách dùng | Cách đọc kết quả |
| --- | --- | --- |
| Chiến dịch từ khóa · `/#p=aso` | Chọn kho, mã app, tối đa 8 đối thủ, 8 thị trường và 40 từ khóa. Bật theo lịch hoặc quét một từ ngay trên màn hình. | Xem lịch sử 7/30/90 ngày, đối thủ vừa vượt hạng, từ khóa nên thử và điểm ước tính. Cửa sổ 7/14/28 ngày so hạng trước và sau lần đầu ghi nhận thay đổi trang. Số ngày có mẫu xuất hiện cạnh kết quả. |
| Theo dõi studio · `/#p=studio` | Tra mã app để nhận diện nhà phát hành, xem danh sách app cửa hàng gợi ý và chọn theo dõi. | Lượt đầu tạo danh mục gốc. Từ lượt sau, xem app mới xuất hiện trong danh mục và ngày phát hành nếu nguồn xác nhận. Phạm vi danh mục do cửa hàng trả quyết định độ phủ. |
| Quảng cáo & doanh thu · `/#p=competitive` | Chọn kho, nước và mã app. Nhập bằng chứng quảng cáo, các bước ở lần mở đầu hoặc màn hình bán gói. Có thể lấy quảng cáo/paywall qua Peekly và ước tính tháng qua Asolytics. | Mỗi mục lưu nguồn và mốc quan sát. Bảng theo tháng phân biệt giá trị 0, giá trị thiếu và khoảng ước tính, giữ đồng tiền cùng phương pháp của nguồn. |
| App của tôi · `/#p=owned` | Nhập báo cáo Apple Summary Sales Daily hoặc Google Play Installs by Country. Bộ thu có thể tự tải bằng tài khoản nhà phát hành. | Đối chiếu chỉ số thực với hạng cùng kho, ngày và nước. Nhập lại bản đầy đủ của một kỳ cập nhật kỳ đó. Xem [hướng dẫn báo cáo nhà phát hành](scripts/owned-reports.md). |
| Hiện diện trên AI · `/#p=visibility` | Lưu thương hiệu, tên gọi khác, câu hỏi, ngôn ngữ và thị trường. Nhập JSON từ SerpApi hoặc bật theo dõi Google AI Mode. | Đọc mẫu câu trả lời, đoạn nhắc app và nguồn trích dẫn. Tỷ lệ tính trên các câu trả lời có nội dung trong kỳ. |

### Vận hành và kết nối

- Lịch thu thập gọi `scripts/daily.py`. Chiến dịch ASO dùng chung kết quả cùng kho, nước, từ khóa và ngày. Theo dõi studio lấy danh mục dù app chưa vào Top. Để bật gửi tin, cấu hình bí mật ở máy chủ rồi chọn kênh cho từng studio. Telegram dùng `TAKI_TELEGRAM_TOKEN` và `TAKI_TELEGRAM_CHAT_ID`, Slack dùng `TAKI_SLACK_WEBHOOK`, Discord dùng `TAKI_DISCORD_WEBHOOK`.
- Peekly dùng `PEEKLY_API_KEY`, Asolytics dùng `ASOLYTICS_PUBLIC_API_TOKEN` ở máy chủ. Người dùng chọn thao tác đồng bộ cụ thể trước khi gọi hai dịch vụ. Chuỗi onboarding được nhập từ bằng chứng quan sát hoặc bản xuất. [Peekly](https://peekly.app/mcp/api) · [Asolytics](https://github.com/Asolytics-Pro/asolytics-app-store-optimization-api)
- Google AI Mode dùng `SERPAPI_KEY` cùng hạn mức `TAKI_VISIBILITY_DAILY_CALLS` và trạng thái cho phép thu thập trên từng câu hỏi. Mặc định hạn mức là 0. [SerpApi](https://serpapi.com/google-ai-mode-api)
- Agent ngoài kết nối endpoint MCP riêng tư `/mcp`. Bốn công cụ chỉ đọc gồm `chart_leaders`, `app_rank_history`, `keyword_positions` và `idea_evidence`. Ví dụ hỏi “Top 10 ứng dụng Google Play miễn phí ở Việt Nam theo lần ghi gần nhất là gì?” để gọi `chart_leaders` với `{"store":"android","country":"VN","limit":10}`. Bản chạy cục bộ lắng nghe trên loopback, bản triển khai riêng tư xác thực người gọi tại cổng Site.

## Kiểm chứng nhu cầu · V2.2

Mở `/#p=validation` để xem ba ý tưởng ưu tiên kiểm chứng tuần này. Trang dùng ngày bảng thương mại đang chọn. Mỗi phiếu gắn với tác vụ cụ thể, nhóm người dùng, nhà phát hành, bằng chứng gốc, phần dữ liệu còn thiếu và phép thử đầu tiên. Có thể mở thẳng từ AI Money Radar, tải Markdown hoặc in một phiếu A4. Bản in ba phiếu nằm tại `/validation/VN/YYYY-MM-DD/week.html`.

- **Hai điểm riêng**. Điểm thị trường cộng hạng tốt nhất (40), số loại bảng (20), độ phủ nhà phát hành (20) và số ngày trong tháng đã xuất hiện (20). Điểm bằng chứng cho MVP chỉ tăng khi nhận xét 1–2 sao nhắc cụm từ liên quan đến tác vụ. Số phản ánh đóng góp tối đa 40, số nhà phát hành ngoài nhà đầu tiên 30, số nhà phát hành có cùng một chủ đề đã phân loại 20 và độ rộng mẫu 10. Đây là thang sàng lọc nội bộ. Không suy ra tỷ lệ khách sẽ mua từ điểm này.
- **Mẫu nhận xét**. Với mỗi mã đã khớp ý tưởng trong bảng trả phí/doanh thu ngày chọn, lấy lần đọc mới nhất trong 30 ngày. Loại ID trùng trong mẫu của từng mã. Chỉ tính bình luận đăng trong 180 ngày đến hết ngày quan sát. Không có ngày hợp lệ được ghi riêng. Mô hình chủ đề tiếng Việt/Anh chạy cục bộ trên nội dung cửa hàng. Cụm từ tác vụ được dò riêng. Mở từng nhóm để đối chiếu nguyên văn đã che thông tin liên hệ, sao, ngày, kho và mã nguồn. Nhóm cùng tên chính và nhà phát hành là ước lượng nhận diện sản phẩm, có thể sai khi tên được địa phương hóa.
- **Giá và mô hình**. Đối chiếu lần ghi cuối cùng của hai ngày riêng biệt cho từng kho, quốc gia và mã app. Phân biệt giá trị thay đổi, trường vừa quan sát được và trường thiếu ở mốc sau. Thiếu nhãn thuê bao không đủ để kết luận app đã bỏ thuê bao.
- **Hàng chờ**. Mỗi lượt lịch sáng của Việt Nam xử lý tối đa 12 nguồn. Giá đến hạn sau một ngày, nhận xét sau ba ngày. Giữ vị trí cho app dẫn đầu các ngách được Money Radar ưu tiên và dành phần còn lại luân phiên giữa các ngách. Bảng hàng chờ hiển thị phạm vi, ngày lấy trước và lỗi nguồn. Mỗi nhóm tác vụ luân phiên hai kho khi cả hai còn nguồn đến hạn. Các lượt bị cửa hàng từ chối hoặc giới hạn tần suất lùi bảy ngày cho đúng mã và loại nguồn. Lỗi khác có thể được chọn lại từ ngày sau. Từng tác vụ có khóa ngắn và biên nhận riêng để tránh ghi trùng khi chạy lại.
- **API**. `POST /api/query` với `resource=validation` đọc bảng, `resource=validation-brief` kèm `key` đọc phiếu. `POST /api/validation-refresh` dùng `day, country, store, appId, chartId, kind` từ hàng chờ. Trình thu `scripts/daily.py` gọi `scripts/validation_daily.py` rồi đối chiếu biên nhận với kết quả đã lưu. Dữ liệu thử trong bộ kiểm thử dùng SQLite tạm.

## AI Money Radar · V2.1

Mở **AI Money Radar** hoặc `/#p=money`. Chọn thị trường và ngày quan sát. Mặc định trang hiển thị ngày gần nhất có bảng thương mại cho thị trường đã chọn.

- **Bảng gốc** cho phép lọc Top Paid và Top Grossing theo kho, mục tổng hợp hoặc trò chơi. Bốn phạm vi trên mỗi kho được thu thập hằng ngày tại Việt Nam theo cấu hình ban đầu. Mỗi bảng dùng tối đa 100 vị trí. Muốn lấy thêm nước, mở **Nguồn và cách tính → Mở bảng** rồi dùng chức năng lấy bảng và cấu hình lịch có sẵn.
- **Top 100 cơ hội** xếp tối đa 100 cặp kho và mã app khớp một MVP. Mỗi hồ sơ có hạng gốc, nguồn, từ đã khớp, điểm thành phần và phạm vi thử. Có thể lọc riêng tiện ích độ khó thấp với tín hiệu trả phí hoặc doanh thu. Các ý tưởng và công sức là giả thuyết sản phẩm.
- **Hồ sơ kiếm tiền** đọc giá tải, nhãn quảng cáo, mua trong app và dấu hiệu thuê bao của đúng kho, quốc gia và mã. Ngày quan sát của hồ sơ có thể cũ hơn bảng. Dùng nút cập nhật trong ngày hiện tại. Trường chưa quan sát hiển thị “Chưa rõ”. Hạng doanh thu không cho biết số tiền thu được.
- **Chi phí dự kiến** dùng khoảng 4–8, 9–16 hoặc 17–28 ngày công theo phạm vi MVP một nền tảng. Mặc định 1.000.000 đồng/ngày, có thể chỉnh trong hồ sơ. Khoảng này là giả định để sàng lọc ý tưởng. Khi lập kế hoạch thật hãy tính riêng vận hành, tiếp thị, bản quyền và phân phối.
- **Danh mục tháng** dùng dữ liệu từ đầu tháng đến ngày đã chọn. Một mã xuất hiện ở nhiều bảng cùng ngày vẫn chỉ có một ngày quan sát. Có thể xem lại tháng cũ bằng cách chọn một ngày của tháng đó. Danh mục gồm tối đa ba thử nghiệm cho các ý tưởng khác nhau. Chế độ quy tắc hoạt động ngay. Khi máy chủ được cấu hình `OPENAI_API_KEY` hoặc `OLLAMA_URL`, nút **Xếp lại bằng AI** dùng mô hình tương ứng để chọn ý tưởng và hướng kiểm chứng trong danh sách có bằng chứng. Dữ liệu nguồn, hạng và dự toán vẫn do hệ thống tính.
- **Tải báo cáo** xuất ZIP của toàn thị trường theo ngày và mức đơn giá đang dùng. Gồm bản tóm tắt Markdown theo quy tắc, Top 100 CSV, toàn bộ vị trí CSV, danh mục tháng CSV và dữ liệu JSON. Bộ lọc trên màn hình chỉ phục vụ tra cứu. Mã nguồn ZIP có thể xây dựng và kiểm thử độc lập.

### Giao diện lập trình

| Phương thức | Đường dẫn | Dữ liệu |
|---|---|---|
| POST | `/api/query` | `{"resource":"money","country":"VN","day":"2026-12-13"}` đọc bảng ngày và danh mục tháng |
| POST | `/api/money-plan` | `{"country":"VN","day":"2026-12-13","mode":"rules"}` hoặc chế độ `llm` khi đã cấu hình |
| GET | `/money/VN/2026-12-13.zip?rate=1000000` | ZIP báo cáo theo ngày và đơn giá nhân công bằng VND |

Khi không truyền ngày, Money Radar dùng ngày gần nhất có bảng trả phí hoặc doanh thu cao tại thị trường đó. Không có dữ liệu thì trang hiển thị trạng thái trống. Bộ chạy `scripts/daily.py` đối chiếu mã bảng và độ sâu đã lưu với kết quả quét trong ngày.

## Cơ hội quốc tế · V2.0

Mở **Cơ hội quốc tế** trong thanh điều hướng hoặc dùng `/#p=scanner`. Chọn ngày theo giờ Việt Nam. Màn hình sử dụng các bảng miễn phí tổng hợp từ 32 nước. Việt Nam là mốc đối chiếu của 31 nước còn lại. Mỗi kho chỉ dùng Top 100 để so ngang. Nếu Google Play Việt Nam có hạng 101–200, hồ sơ vẫn hiển thị hạng đã biết bên ngoài Top 100. Xem **32 thị trường** để kiểm tra độ phủ, nguồn và hai mốc so sánh. Trang đọc dữ liệu đã thu thập, không tự gửi thêm truy vấn ra cửa hàng.

- **Top 100** chọn tối đa 100 cặp kho và mã app từ các ứng dụng vào Top 50 ở ít nhất một nước khác, có ngách và ít nhất một mã tham chiếu còn lại cùng ngách, cùng kho. Đổi bộ lọc sẽ xếp lại trong phạm vi lọc. Hai mã có thể cùng thương hiệu và nhiều mã có thể cùng ý tưởng. Tên được ghép theo cụm từ có biên từ. Khi tên bản địa khác nhau, ưu tiên nhóm có nhiều lần khớp nhất rồi ưu tiên hạng tốt nhất. Không ghép app theo tên giữa hai kho.
- **Chênh lệch VN** yêu cầu Top 20 ở tối thiểu hai nước khác và đủ Top 100 Việt Nam cùng kho. Phân biệt hạng 51–100, hạng sau 100 và chưa đủ dữ liệu. Chưa thấy trong Top 100 không cho biết mức sử dụng hoặc khả năng tải tại Việt Nam.
- **Tăng nhanh** yêu cầu đang ở Top 50 và tăng tối thiểu 10 bậc trong một ngày hoặc 25 bậc trong bảy ngày tại cùng nước, cùng mã, kho, nguồn và bảng. Không gán hạng giả cho app vắng ở mốc trước. Xem riêng mục ra mắt trong 90 ngày khi chưa có lịch sử. Một lần quan sát ngày phát hành gần đây tại một nước không đảm bảo đây là ngày phát hành toàn cầu.
- **Ngách tiềm năng** đếm riêng từng kho. Ưu tiên ngách khi có ít nhất hai mã vào Top 20 ở tổng cộng ba nước ngoài Việt Nam trở lên và tối đa ba tên khớp trong Top 100 Việt Nam. Cần kiểm tra bằng từ khóa bản địa. Các ngách thiếu từ khóa có thể bị đếm thiếu.
- **Bản tin CEO** tách năm hướng kiểm chứng thuộc các ngách khác nhau từ danh sách đầu. Bản ZIP gồm 10 tệp. Mở `00_BAN_TIN_CEO.html` để đọc ngoại tuyến hoặc in. Các tệp còn lại gồm bản Markdown, bảng ưu tiên, chênh lệch, tăng hạng, thị trường, ngách, thứ hạng theo nước, dữ liệu JSON và app mới. Xuất theo toàn bộ báo cáo ngày. Không áp dụng bộ lọc tạm của giao diện.
- **Tải đặc tả lập trình** dùng một hồ sơ chính và tối đa ba mã cùng ngách. Bộ 14 tệp gồm đặc tả, màn hình, API, SQLite, danh sách việc, bản mẫu và `13_thi_truong.md`. Tên dự án và các gợi ý lấy từ mẫu theo ngách. Không có lệnh gọi mô hình ngôn ngữ trả phí. Thông tin từ cửa hàng là dữ liệu tham khảo. Thử với người dùng Việt Nam trước khi quyết định đầu tư.

### Điểm quốc tế

| Thành phần | Tối đa | Cách tính |
| --- | ---: | --- |
| Hạng tốt nhất ngoài Việt Nam | 25 | Top 5, 10, 20, 50 và 100 lần lượt nhận 25, 21, 17, 10 và 5 điểm |
| Phạm vi | 20 | Mỗi nước khác vào Top 50 cộng 4 điểm, tối đa 20 |
| Chênh lệch | 20 | Khi đạt tiêu chí, ngoài Top 100 VN được 20, hạng 51–100 được 12 |
| Mật độ tên khớp | 15 | Đủ tín hiệu quốc tế và có tối đa ba tên ở Việt Nam được 15, bốn hoặc năm tên được 7 |
| Tăng hạng | 15 | Tăng nhanh được 15, có tăng nhưng dưới ngưỡng được 5 |
| Phát hành | 5 | Có ngày phát hành trong 90 ngày tại một thị trường khác |

Điểm ưu tiên nghiên cứu và độ phủ tiêu chí tách riêng. Dữ liệu thiếu không cộng điểm. Khi bằng điểm, lần lượt xếp theo độ phủ tiêu chí, số nước đạt Top 20, hạng cao nhất và mã hồ sơ. V1.9 và V2.0 đo các tiêu chí khác nhau. Không dùng hai loại điểm để so sánh trực tiếp.

### Cập nhật và mở lại báo cáo

- Sau các bước thu thập, `scripts/daily.py` gọi `POST /api/scanner-save` với `day` lấy từ kế hoạch. Tập lệnh đọc lại `POST /api/query` với `resource=scanner`, `edition`, `receipt=true` và đúng ngày. Nếu mã, danh sách, số lượng hoặc ngày khác nhau thì báo lỗi. Không ghi đè bản đã lưu. Chạy lại khi cùng tập bảng nguồn và phiên bản tính điểm sẽ dùng lại bản cũ. Khi có thêm bảng trong ngày, lưu một bản mới. Quy trình giữ riêng các lỗi thu thập và lỗi bản tin.
- API đọc `POST /api/query` với `resource=scanner` và `day` tùy chọn trả bảng, tín hiệu, tiêu chí và lịch sử. Chỉ định `edition` để mở đúng bản cũ. `GET /scanner/<edition>.zip` trả báo cáo. `POST /api/scanner-spec` với `day`, `edition` và `ref` hợp lệ trả bộ đặc tả. Bản lưu giữ nguồn và điểm lúc kết xuất. Đặc tả tạo khi bấm nút bằng mẫu tại phiên bản đang chạy.
- Máy chủ ghi dữ liệu vào bảng `scanner_editions` qua migration `0008_scanner.sql`. Dữ liệu snapshot nén gzip và mã hóa base64 để tương thích D1 và SQLite. Bản mã nguồn không chứa dữ liệu vận hành. Các bài thử `scripts/verify-scanner.mjs` dùng SQLite trong bộ nhớ. Chạy `npm test` sau khi build để kiểm tra toàn bộ phiên bản.
- Cài riêng trên máy không tự tạo tác vụ đám mây. Để tạo báo cáo qua giao diện, lấy dữ liệu ở Thị trường quốc tế, sau đó bấm **Báo cáo CEO**. Bản trực tuyến sử dụng lịch quét có sẵn lúc 04:30 giờ Việt Nam.

## Hiệu quả kinh doanh · V1.9

1. Vào **Hiệu quả kinh doanh**. Chọn nước và ngày. Dữ liệu đến từ bản gần nhất trong ngày của từng bảng miễn phí tổng hợp và trò chơi, tối đa 100 vị trí mỗi bảng. Hồ sơ được nhận diện qua cụm từ trong tên nên có thể sót hoặc nhầm ngách. Có thể lọc kho, loại bảng, mật độ, tên và ngách trước khi lấy 100 hồ sơ đầu. **Gộp theo ngách** giữ ứng dụng điểm cao nhất của mỗi ngách sau khi lọc. Trong hai kho, cùng tên vẫn là hai hồ sơ. Cùng mã có thể xuất hiện trong hai bảng khác nhau.
2. Mở hồ sơ để xem cách tính, đối thủ và gợi ý thử nghiệm. Chọn **Tạo đặc tả** để chuyển ngách và ưu tiên hồ sơ đang xem trong AI App Builder. Gợi ý dựa trên mẫu sản phẩm theo ngách, điểm và chủ đề phản hồi đã phân loại. Đọc lại các nhận xét trước khi ra quyết định. Gợi ý chưa chứng minh nhu cầu trả tiền.
3. **Phát hiện sớm** dùng cả các ứng dụng chưa khớp ngách. Chỉ đối chiếu nước, kho, loại bảng và nguồn giống nhau ở đúng ngày liền trước hoặc 7 ngày trước. Hạng tăng bằng hạng trước trừ hạng hiện tại. Tăng mạnh khi hạng hiện tại từ 1 đến 50 và tăng ít nhất 10 bậc trong một ngày hoặc 25 bậc trong bảy ngày. Vào Top 50 yêu cầu cả hai bảng liên tiếp có ít nhất 50 vị trí. Ra mắt gần đây cần ngày phát hành cách ngày phân tích từ 0 đến 90 ngày. Dấu gạch là thiếu dữ liệu.
4. **Tính hiệu quả** chọn một ngách, kho và thời điểm. Dùng số liệu của nhóm hoặc bấm **Điền ví dụ** để thử. **Lưu kịch bản** ghi lại kết quả cùng giả định và bằng chứng. **Đã lưu** hiển thị tối đa 100 bản gần nhất của quốc gia để so sánh. Đổi đầu vào rồi tính lại để tạo phiên bản mới. Tải JSON để chuyển toàn bộ dữ liệu một bản. Báo cáo ZIP xuất toàn bộ thị trường theo ngày, gồm đề xuất Markdown, ba bảng CSV và dữ liệu nguồn JSON. Bộ lọc tạm trên màn hình không thay đổi báo cáo.

### Cách tính điểm ưu tiên

| Tiêu chí | Tối đa | Cách tính |
| --- | ---: | --- |
| Thứ hạng | 30 | Làm tròn lên 30 × (101 − hạng) / 100 |
| Mật độ | 20 | Làm tròn (100 − mật độ) / 5. Mật độ bằng 8 × số hồ sơ khớp trong Top 100 cộng 10 × số khớp trong Top 20, tối đa 100. Dưới 30 là ít, từ 60 là nhiều. Chỉ chấm khi có đủ 100 hạng |
| Hai kho | 15 | Cả hai kho có hồ sơ thuộc ngách trong cùng loại bảng |
| Đà tăng | 15 | Tăng mạnh 15, nếu chỉ vào Top 50 thì 10, tăng ít hơn ngưỡng thì 5 |
| Hiện diện quốc tế | 10 | Mỗi nước khác có cùng mã trên cùng kho và bảng trong ngày cộng 2 |
| Nhận xét | 10 | Mẫu gần nhất trong 30 ngày có ít nhất 10 nhận xét và 3 nhận xét 1–2 sao cùng chủ đề |

Thiếu dữ liệu không được cộng điểm. Độ phủ là trọng số các tiêu chí đủ dữ liệu. Cùng điểm thì xếp theo độ phủ, thứ hạng rồi mã hồ sơ. Mật độ chỉ mô tả nhóm app nhận diện được trong bảng. Danh sách ít tên có thể do từ điển chưa đủ.

### Ước lượng và mô hình dòng tiền

- Chế độ giả định dùng khoảng cài đặt tự nhập. Chế độ dùng ước lượng đã lưu lấy tỷ trọng từ Ngách & ý tưởng theo đúng nước, kho, ngách và ngày. Trong hai chế độ này, giá trị cơ sở của khoảng là trung điểm.
- Chế độ mẫu dùng lượng cài đã biết của app đối chứng chia cho tỷ trọng của app đó trong mẫu độc lập cùng ngách. Lấy tỷ trọng ở cận trên để tính quy mô thấp và ngược lại. Nhân từng quy mô với thị phần mục tiêu của ứng dụng đang lên kế hoạch. Không lấy thứ hạng để suy ngược doanh thu đối thủ.
- Tỷ lệ trả tiền có thể lấy từ thử nghiệm cùng giá. Với mẫu đại diện và quan sát độc lập, áp dụng [khoảng Wilson 95% theo NIST](https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm) riêng cho từng tỷ lệ. Khoảng này không bao gồm sai lệch chọn mẫu hoặc sai số của lượng đối chứng. Ba kịch bản tài chính ghép các biên giả định, không có mức đảm bảo 95%.
- Vốn ban đầu bằng tổng ngày công nhân đơn giá cộng khoản một lần. Mỗi lượt cài mới trong kỳ 30 ngày phát sinh tối đa một lần mua. Doanh thu gộp bằng số người mua được làm tròn nhân giá. Trừ tỷ lệ khấu trừ rồi trừ vận hành và tiếp thị mỗi tháng để ra dòng tiền. Hoàn vốn bằng số tháng nguyên nhỏ nhất bù vốn khi dòng tiền dương. Dòng tiền 12 tháng bằng dòng tiền tháng nhân 12 trừ vốn. Mô hình giữ các tháng như nhau sau phát hành, chưa tính thời gian xây dựng, thuế, gia hạn và giá trị thời gian của tiền. Tất cả đơn giá dùng VND.

### API của V1.9

- `POST /api/query` với `resource` là `business`, `business-history` hoặc `business-report`. Truyền `country` và `day` dạng YYYY-MM-DD. Thêm `caseId` khi mở một kịch bản đã lưu theo nước.
- `POST /api/business-case` nhận `country`, `store`, `day`, `key` và `input`. Chế độ `plan`, `sample` hoặc `saved`. Yêu cầu ghi cần `save=true` và `previewId` trùng với mã trả về khi tính thử. Nếu nguồn hoặc giả định thay đổi, API trả 409. Các bộ số liệu thử và trường bắt buộc nằm trong `scripts/verify.mjs`.
- `GET /business/VN/2026-12-13.zip` là ví dụ đường dẫn xuất theo ngày có dữ liệu. Đổi mã quốc gia hoặc ngày theo bảng đã thu thập. Báo cáo tạo từ dữ liệu mới nhất của ngày đã chọn. Trên trang riêng tư, chỉ người có quyền mới có thể tải.
- Khi cập nhật từ 1.8, chương trình cục bộ tự thêm bảng `business_cases`. Giữ nguyên tệp SQLite hiện có và sao lưu trước khi nâng cấp. Ứng dụng trực tuyến dùng migration `0007_business.sql`.


## AI App Builder

1. Chọn **AI App Builder** hoặc mở từ **Ngách & ý tưởng**, **Săn cơ hội** hoặc **Hồ sơ đối thủ**. Chọn quốc gia, ngày dữ liệu và ngách. Đối chiếu từ 2 đến 8 hồ sơ, trong đó ít nhất một hồ sơ thuộc ngách chính. Một sản phẩm xuất hiện trên hai kho có hai hồ sơ. Có thể thêm ứng dụng ở ngách khác cùng loại. Hồ sơ thiếu vẫn có thể dùng để đối chiếu thứ hạng. Với dữ liệu hôm nay, có thể lấy thêm hồ sơ.
2. Chọn **Định hình sản phẩm**. Đặt tên, nhóm khách hàng, lợi ích, mục tiêu, người phụ trách và ràng buộc. Chọn nền tảng web, di động hoặc cả hai. Bổ sung tính năng, chọn hướng khác biệt và mô hình kinh doanh. Điền đồng thời giá VND và lượng bán trong tháng nếu muốn thử kịch bản doanh thu gộp. Chỉ tính toán trên giả định tự nhập. Bản mẫu không thực hiện thanh toán.
3. Chọn **Tạo bộ đặc tả** để đọc, **Thử bản mẫu** để thao tác trong trang, **Tải tệp** hoặc **Tải ZIP** để bàn giao. **Lưu phiên bản** tạo bản cố định của nội dung vừa xem ở thị trường đang chọn. Các thay đổi cần được xem trước lại. Chọn **Đã lưu** để mở lại hoặc tạo biến thể. Lưu lặp lại cùng nội dung sẽ dùng lại bản cũ.
4. Mở `00_BAT_DAU.md` trong ZIP để giao AI lập trình. Các tệp 01–04 mô tả sản phẩm, căn cứ, màn hình và kiến trúc. Tệp 05–06 là lược đồ SQLite và hợp đồng OpenAPI. Tệp 07–10 gồm thử giá, nghiệm thu, danh sách công việc CSV và cấu hình JSON. Mở `11_ban_mau.html` trực tiếp trong trình duyệt để thử luồng bằng dữ liệu mô phỏng. Chạy `python3 12_kiem_tra.py` trong thư mục giải nén để kiểm tra lược đồ mẫu trên SQLite trong bộ nhớ. Nhóm triển khai cần viết ứng dụng thực và thực thi riêng các ca nghiệm thu.
5. Mô hình Naive Bayes cục bộ phân loại chủ đề nhận xét nếu có dữ liệu. Quy tắc và mẫu theo ngách tổng hợp hồ sơ, thứ hạng, đánh giá và từ khóa đã có đến ngày chọn. Chỉ ưu tiên chủ đề khi có ít nhất 3 phản hồi 1–2 sao cùng chủ đề trong mẫu từ 10 nhận xét. Đây là tín hiệu để thiết kế phép thử, có thể sai lệch khi mẫu nhỏ. Phần tạo đặc tả không gọi mô hình ngôn ngữ ngoài. Hướng khác biệt, cách thu phí và mục tiêu 7/10 người dùng đều là đề xuất cần kiểm chứng.
6. API đọc qua `POST /api/query` với `resource` là `builder` hoặc `builder-history`. Đọc theo `country`, `day`, `key` hoặc `packId` cho bản đã lưu. Gửi `country`, `day`, `key`, `briefId`, `refs` và `config` tới `POST /api/builder-preview`. Giữ nguyên các trường và thêm `previewId` bằng `id` vừa nhận khi gọi `POST /api/builder-save`. Nếu có thay đổi, máy chủ trả 409. `GET /packs/<id>.zip` tải bản đã lưu trong Site riêng tư. Nội dung người dùng nhập sẽ có trong ZIP. Không đưa bí mật hoặc dữ liệu khách hàng thật vào đặc tả.
7. Chạy `python3 scripts/build.py` và `node scripts/verify.mjs` để kiểm tra luồng chọn nhiều kho, phân tách thị trường, phiên bản, cấu hình, nghiệp vụ và tệp xuất. Quá trình cập nhật bảng xếp hạng hàng ngày vẫn độc lập với các bộ đặc tả đã lưu.

## Hồ sơ đối thủ

1. Vào **Hồ sơ đối thủ** rồi chọn kho, quốc gia và app. Có thể mở trực tiếp từ Hồ sơ ứng dụng, So sánh đối thủ, Săn cơ hội hoặc Trợ lý AI. Chọn **Lấy hồ sơ** để đọc trang công khai. Nút cập nhật dùng lại bản trong sáu giờ gần nhất cùng ngày. Dữ liệu gồm giá tải, dấu hiệu mua trong app, quảng cáo, phiên bản, ghi chú, nhà phát hành và URL ảnh khi có. Mốc thời gian hiển thị theo giờ Việt Nam.
2. App Store có thể công bố nhiều phiên bản. Khi trang chính không đọc được, thử Apple Lookup với ít trường hơn. Google Play cung cấp phiên bản hiện hành trong nguồn này. Lịch sử TAKI tổng hợp tối đa 60 lần lưu gần nhất và khử trùng theo số phiên bản. Trung vị cần ít nhất ba bản có ngày cập nhật. Bảng thay đổi so sánh các lần quan sát, bỏ qua trường bị thiếu. URL ảnh thay đổi không chứng minh nội dung ảnh đã đổi.
3. **Ảnh** mở tối đa 12 hình giới thiệu theo thứ tự kho. Gợi ý dựa trên hướng và kích thước được công bố, không xác nhận nội dung giao diện bên trong ứng dụng. Các liên kết ảnh phụ thuộc vào kho và có thể hết hiệu lực. Không đóng gói ảnh của bên khác vào mã nguồn.
4. **So sánh & ASO** có thể chọn một đối thủ cùng bảng và lấy hồ sơ của đối thủ đó. Tự chọn chỉ dựa trên tên theo từ điển và khoảng cách hạng. Có thể đổi bằng tay. Đối chiếu tối đa 50 từ khóa đã quét trong 30 ngày. Mỗi từ so hai ngày có dữ liệu gần nhất. Chỉ tính biến động khi app xuất hiện ở cả hai mẫu. Không suy luận vị trí quảng cáo hay lưu lượng từ khóa từ thứ tự kết quả.
5. **Tạo khác biệt** kết hợp nhóm sản phẩm, vị trí từ khóa, dấu hiệu kiếm tiền và mô hình phân loại chủ đề từ các nhận xét đã lưu. Đây là luật đề xuất phép thử. Đội nghiên cứu cần kiểm chứng với người dùng. Khi app có trong bảng, bấm **Tạo hồ sơ kiểm chứng** để chuyển sang công việc R&D. **Tải .md** xuất dữ liệu và giả thuyết của phạm vi đang xem.
6. **Theo dõi hồ sơ** là lựa chọn riêng cho từng mã, kho và quốc gia. Tác vụ chạy lúc 04:30 nếu đang bật sẽ kiểm tra danh sách và ghi hồ sơ chưa có trong ngày, kể cả khi app đã rời bảng. Dừng theo dõi giữ nguyên lịch sử. Lượt quét thứ hạng và từ khóa có cơ chế riêng. Không tự bật theo dõi khi xem app. Nếu nguồn từ chối hoặc đổi định dạng, giữ dữ liệu trước đó và kiểm tra competitors.errors trong kết quả chạy. Không chuyển quyền truy cập Site cho cửa hàng.
7. Khi cần tạo tệp từ nguồn công khai, chạy `python3 scripts/public_profile.py ios VN 6754134922` hoặc `python3 scripts/public_profile.py android VN com.ss.android.ttmd.video` từ thư mục đã giải nén, cần Python 3 và Node.js. Nhập tệp JSON trong ngày tại ứng dụng tương ứng. Chỉ nhập từ nguồn tin cậy. Mã, kho, URL và ngày phải khớp. Tệp nhập do người vận hành cung cấp, không có chữ ký từ kho.
8. API đọc dùng POST /api/query với resource rival, rival-md hoặc rival-plan. Tham số hồ sơ gồm store, country, collection, category, appId, day và peerId nếu muốn. POST /api/rival-capture lấy dữ liệu hiện tại cho app có bằng chứng. POST /api/rival-monitor bật hoặc dừng qua enabled dạng boolean. Luồng tự động dùng cùng quyền dịch vụ của Site, đọc lại theo mã vừa lưu. Chỉ số doanh thu thực, tỷ lệ chuyển đổi, giá gói cụ thể khi chưa biết và tần suất dùng không được suy ra từ hồ sơ.


Ứng dụng nội bộ đọc, lưu và phân tích thứ hạng theo kho và quốc gia. Trang chính dùng bảng thực. Đường dẫn `/demo` mở giao diện dùng dữ liệu minh họa của phiên bản trước.

## Ngách & ý tưởng · 1.6

Mở `/#p=niches&c=VN`. Chọn quốc gia và ngày. Trang này đối chiếu cả hai kho ở bảng miễn phí tổng hợp và trò chơi, bất kể bộ lọc của trang trước. Số vị trí đọc là tổng của tối đa 100 vị trí mỗi bảng, không phải số sản phẩm duy nhất. Bảng trò chơi định kỳ hiện tập trung ở Việt Nam.

- Bản tin chọn tối đa 10 ngách, mỗi ngách có một ý tưởng gốc, phép thử và cách khảo sát mức sẵn sàng trả phí. Các ý tưởng có thể xuất hiện lại giữa các ngày. Mở Tất cả ngách để xem cả nhóm chưa đủ điều kiện vào bản tin. Nhấn tên nhóm để xem mẫu, đối thủ và tạo đặc tả Markdown. Bản lưu được liên kết với ứng dụng tham chiếu có thứ hạng tốt nhất trong nhóm. Mở Kho đặc tả để tải lại.
- Bộ từ điển trong backend/niche-catalog.js có 30 nhóm. Tên ứng dụng được chuẩn hóa trước khi đối chiếu cụm từ có ranh giới, mỗi vị trí chỉ thuộc một nhóm. Có thể sót tên bản địa hoặc gắn nhầm chức năng. Chỉ dùng từ khóa tiếng Việt cho VN và tiếng Anh cho thị trường khác. Mô hình cục bộ của bản trước phân loại phản hồi. Thứ tự và ý tưởng được xác định bằng quy tắc và mẫu, không cần dịch vụ tạo văn bản.
- Để vào bản tin, hai kho phải đủ Top 100 cùng loại bảng, mỗi bên có ít nhất một tên khớp và ít nhất một app trong Top 50. Điểm 100 gồm hạng 35, hai kho 20, ít tên khớp 20, độ phủ quốc tế 10, phàn nàn lặp lại 10 và mức tăng từ 10 bậc sau một ngày 5. Độ phủ quốc tế đếm quốc gia có cùng mã, kho và loại bảng, không ghép app giữa hai hệ điều hành. Mở Phương pháp để xem các ngưỡng.
- Kiểm tra đối thủ cho phép đọc từng mã và lấy dữ liệu từ khóa của hai kho. Chỉ dùng đợt gần nhất trong bảy ngày, tối đa 20 kết quả đầu sau khi khử trùng theo mã. Chỉ xem là ít tên khớp trong cả hai mẫu khi đủ 20 kết quả mỗi kho và 1–5 tên khớp mỗi bên, đồng thời đủ điều kiện ít app ở Top 100. Bất kỳ bên nào có từ 6 kết quả khớp sẽ loại khỏi bộ lọc ít app. Số liệu tìm kiếm và kịch bản quy mô bổ sung vào bản đã lưu khi xem, không tính lại điểm. Nhấn Tính lại để ghi nhận thay đổi bằng chứng bảng và đánh giá. Xem lại bản đặc tả đã lưu để lấy chính xác nội dung cũ.
- Ước tính nhận số lượt cài mới trong một mẫu và hai mốc tỷ trọng của mẫu trong tổng ngách. Dùng chung 30 ngày kết thúc vào ngày bảng, cùng kho, quốc gia, ngách, định nghĩa lượt cài và hai căn cứ độc lập. Số lượt trong mẫu chia tỷ trọng cao cho cận dưới, chia tỷ trọng thấp cho cận trên. Làm tròn đến lượt gần nhất. Kết quả là kịch bản theo đầu vào người dùng, không tự kiểm chứng nguồn, không có khoảng tin cậy thống kê. Không suy ra tiền, lượng tải hay thị phần chỉ từ thứ hạng. Nhấn Lưu kịch bản sau khi kiểm tra số. Bản xem thử chưa ghi dữ liệu.
- Sau khi thu bảng, scripts/daily.py gọi POST /api/daily-ideas cho VN khi có ít nhất một bảng VN liên quan thành công. Kiểm tra lại bằng POST /api/query với resource niches, day, country và briefId. Kết quả in ra có ideas.id và danh sách ý tưởng. Bản giống nhau có cùng SHA-256. Mỗi ngày chọn bản mới nhất. Đối chiếu ý tưởng hôm trước chỉ áp dụng khi cùng phiên bản và có đủ nguồn cùng phạm vi. Nếu bản tin lỗi, kiểm tra nguồn, chạy lại cùng lệnh. Một lần chạy lại không xóa phiên bản trước và sử dụng bộ nhớ đệm của các bảng hợp lệ.
- Các phép đọc qua POST /api/query dùng resource niches, niche-report hoặc idea-spec. Dùng key của nhóm để lấy đặc tả. POST /api/niche-search dùng key, ngày hiện tại và quốc gia. POST /api/niche-size nhận key, store, country, day, observed, low, high, sample, benchmark và aligned. Lần lưu gửi thêm save và previewId. POST /api/save-idea-spec yêu cầu previewId trùng kết quả idea-spec.
- Chạy `python3 scripts/build.py` rồi `node scripts/verify.mjs` để kiểm tra bằng dữ liệu tách riêng trong bộ nhớ. Bản nguồn tải về không đi kèm dữ liệu người dùng hoặc khóa dịch vụ.

## Săn cơ hội và viết đặc tả từ bản 1.5

1. Chọn kho, quốc gia, ngành, bảng và ngày. Mở Săn cơ hội hoặc dùng câu “Top 5 app nên nghiên cứu” trong Trợ lý AI. Nhấn Phân tích để mở bảng điểm. Mỗi loại dữ liệu thiếu được đánh dấu riêng. Tổng điểm giữ nguyên thang 100. Độ phủ dữ liệu đo trọng số có quan sát. Các điểm không phải xác suất thắng hay doanh thu dự báo.
2. Điểm ưu tiên gồm hạng hiện tại 20, độ phủ 15, tăng sau 7 ngày 20, tuổi app 10, khoảng trống sao 10 và phàn nàn lặp lại 25. Mở Cách tính điểm để xem ngưỡng. Số nước là mẫu cùng ngày, kho, loại bảng và danh mục có dữ liệu. Nhà phát hành được đếm theo tên trong chính bảng. Để so sánh tương đối nên bổ sung mẫu cho cả hai bên.
3. Dùng Lấy nhận xét 3 app để lấy mẫu cho tối đa ba app điểm cao nhất trong toàn bảng chưa có mẫu trong 7 ngày. Quét thủ công từng app dùng bộ nhớ đệm 12 giờ. Khi Apple không phản hồi trực tiếp, mở Phân tích → Nhập tệp nhận xét từ Apple. Chỉ nhận trang đầu RSS JSON trong 48 giờ, khớp kho, nước và mã ứng dụng. Dữ liệu do người dùng nhập cần được đối chiếu nguồn. Không lưu tác giả. Mỗi app dùng một lượt lấy gần nhất trong 30 ngày tính tới cuối ngày bảng, tối đa 50 nhận xét. Đánh giá có thể được viết trước đó. Chủ đề do Naive Bayes phân loại, có thể sai.
4. Tăng nhanh quốc tế lọc các mã tăng ít nhất 20 hạng ngày liền trước, mới lọt Top 50 trên hai bảng đủ độ sâu hoặc tăng 3 ngày liên tiếp cùng nguồn. Xếp tối đa 10 mã theo số nước phát tín hiệu, số ngày tăng (giới hạn 3), hạng tốt nhất rồi mã. Mỗi lần đọc đều tính lại. Chương trình hằng ngày lưu bản tổng hợp khi xử lý thành công bảng tổng hợp miễn phí VN mỗi kho. Có thể chạy lại cùng dữ liệu.
5. Chọn Tạo đặc tả .md. Hệ thống ghép bằng chứng và giả thuyết vào một trong 7 kịch bản gốc, không cần khóa mô hình. Sửa thông tin, xem trước, lưu phiên bản hoặc tải trực tiếp. Kho đặc tả liệt kê 100 bản mới nhất theo kho và quốc gia. Lưu cùng nội dung hai lần chỉ tạo một phiên bản. Bản thay đổi có mã SHA-256 riêng. Phần Tạo hồ sơ kiểm chứng chuyển giả thuyết và ngưỡng quyết định sang Cơ hội sản phẩm.
6. API đọc qua POST /api/query với resource hunter, hunter-detail hoặc project-specs. Gửi chartId và appId cho hunter-detail. POST /api/blueprint nhận chartId, appId, settings tùy chọn. POST /api/freeze cần thêm previewId đúng id bản xem trước. Đọc lại qua project-specs và specId. Các đường dẫn POST /api/review-feed, /api/review-candidates và /api/hunter-digest lần lượt dùng cho nhập đánh giá, lấy mẫu và lưu bản tổng hợp theo ngày. Giữ cùng store, country, category, collection, day trên các yêu cầu.

## Các chức năng từ 1.3

- 32 thị trường, 35 nhóm chuyên ngành và một bảng tổng hợp. Có bộ chọn miễn phí, trả phí, doanh thu cao. Thứ hạng doanh thu chỉ là vị trí trong bảng của kho. Mỗi tổ hợp được kiểm tra khi gọi nguồn. Có tổ hợp trả ít dòng hoặc không có dữ liệu.
- Mặc định 74 bảng định kỳ gồm miễn phí tổng hợp của 32 nước trên hai kho và thêm 10 bảng tại Việt Nam. Trong Nguồn & vận hành, bật hoặc dừng từng bảng. Có thể chọn chu kỳ 1, 2 hoặc 7 ngày theo từng bảng. Thời điểm chạy chung là 04:30 giờ Việt Nam. Độ sâu thực lấy ở verified_depth nếu có, nếu trống thì dùng depth của bản 1.1. Apple yêu cầu 100, Google Play yêu cầu 200. Hạng cũ và mới được ghép theo kho, bảng, ngành, nước và ngày liên tiếp, lịch sử đọc tối đa 365 ngày đã lưu.
- Dùng Trợ lý AI để hỏi về app đã chọn hoặc bấm một chức năng. Bộ nhận dạng câu hỏi cục bộ chọn truy vấn, dữ liệu được truy lại từ DB, biểu mẫu trả lời giới hạn ở các số đã tính. Phần ảnh giới thiệu hiển thị tư liệu thật và đo kích thước ảnh đầu. Bản tin sinh bằng mô hình ngôn ngữ cần cấu hình riêng.
- Giao diện dùng POST /api/query kèm trường resource và tham số JSON cho các phép đọc, chẳng hạn {"resource":"market","store":"android","country":"VN","category":"games","collection":"top_free"}. Không truyền bí mật trong URL. Bảng nhập dùng POST /api/import-feed với feed gốc trong JSON, giới hạn 1,5 MB. Tìm ngoài bảng qua POST /api/discover, đọc ảnh qua /api/creative, truy vấn có dẫn chứng qua /api/assistant. Các ID nhóm có trong backend/catalog.js.

## Thu thập nền

Lịch của phiên bản trực tuyến chạy theo giờ Việt Nam. Từ bản mã nguồn đã giải nén có thể dùng python3 scripts/daily.py với URL gốc của Site làm tham số. Chương trình nhận quyền dịch vụ riêng của Site qua stdin, giữ trong bộ nhớ, chỉ chuyển đến Site. Đọc URL Apple RSS công khai riêng, áp dụng xác thực theo mã bảng và ngày trước khi nhập. Tiến trình thứ hai cần đợi tiến trình đầu trả về. Dữ liệu nhập được ghi nhãn apple_file và ngày cập nhật của Apple. Người quản trị cũng có thể chọn tệp JSON trong Nguồn và vận hành. Dùng quyền dịch vụ của Site trên đúng URL riêng tư của nó, không cần phiên của trình duyệt. POST JSON /api/query với {"resource":"plan"}, chia items thành từng nhóm 4, gọi POST /api/batch với {"items":[...]} cho từng nhóm. Đối chiếu số lượt, count, day, id và readback. Thử lại một lần riêng dòng lỗi. Sau khi có mốc mới của Việt Nam, gọi POST /api/report với mode rules cho bảng miễn phí tổng hợp mỗi kho. Kiểm tra bằng /api/query với resource market. Một lần chạy lỗi không loại mốc trước. Không sử dụng khóa mô hình cho tác vụ nền.

## Chạy trên máy cá nhân

Cần Node.js 22.13 trở lên và Python 3. Chạy các lệnh bên dưới từ thư mục dự án.

```sh
npm run build
npm test
npm run collect
npm start
```

Mở http://127.0.0.1:8787. Lịch sử nằm trong `data/taki.sqlite`. Lệnh `npm run collect` an toàn khi chạy lại trong cùng ngày. Máy chủ cá nhân chỉ lắng nghe trên localhost. Có thể đặt trình lập lịch của máy chạy lệnh này lúc 04:30 theo giờ Việt Nam.

## Môi trường đã xuất bản

Worker JavaScript và Cloudflare D1 vận hành trên Site riêng tư. Quyền truy cập Site giới hạn ở chủ sở hữu, áp dụng cho toàn bộ API dùng chung. Các thay đổi quyền truy cập rộng hơn cần phân quyền người dùng trong backend trước khi triển khai. SQLite lưu cục bộ và D1 trên máy chủ dùng cùng lược đồ. Bí mật nằm trong môi trường chạy. API dịch vụ riêng tư nhận quyền từ Sites.

- GET `/api/market?store=ios&country=VN` đọc bảng, ngày đã lưu, quy tắc, hồ sơ và bản tin.
- POST `/api/daily` với JSON `{}` lấy hai bảng Việt Nam. Kiểm tra từng `outcomes[].ok`. Công việc chạy lại sẽ bỏ qua nguồn đã thành công trong ngày. Đọc lại từng kho qua `/api/market`.
- POST `/api/collect` nhận store và country. Các giá trị cho phép là ios, android và VN, US, JP.
- POST `/api/baseline` chỉ khôi phục hai bảng thật Việt Nam ngày 13/12/2026 đã thu vào khoảng 05:18 (+07). Mỗi bảng có 50 dòng. Dữ liệu và thời gian nhập gốc cố định trong mã phát hành.
- GET `/api/history`, `/api/evidence`, GET/POST `/api/keyword`, `/api/reviews`, POST `/api/watch`, `/api/opportunity`, `/api/report` phục vụ các màn hình trong sản phẩm. POST dùng JSON.
- Dữ liệu hạng giữ theo nguồn, kho, quốc gia, ngày Việt Nam và phiên bản nội dung. Điểm sao, thể loại và ngày phát hành chỉ điền nếu nguồn cung cấp. Nguồn mất kết nối vẫn đọc được mốc cũ.
- Các vị trí tìm kiếm lấy từ endpoint thực của nguồn. Kết quả có thể khác giao diện cá nhân hóa. Từ khóa và nhận xét được lấy theo yêu cầu và có bộ nhớ đệm 12 giờ. Thống kê nhận xét áp dụng cho mẫu thu được. Cảnh báo chỉ hiển thị bên trong ứng dụng.
- Naive Bayes chạy trực tiếp với nhóm câu ví dụ tiếng Việt, Anh và Nhật. Độ chính xác chưa được đánh giá trên tập nhãn độc lập. Số liệu và bản tin mặc định tính theo quy tắc.
- Biên tập bản tin bằng OpenAI dùng `OPENAI_API_KEY` và tùy chọn `OPENAI_MODEL`. Bản tự chạy có thể dùng `OLLAMA_URL` và `OLLAMA_MODEL`. Khi được bật, mô hình chỉ nhận danh sách app và biến động được chọn, trả danh sách ID cùng góc kiểm chứng. Máy chủ kiểm tra lại ID, giới hạn số đề xuất, lưu phiên bản và tránh gửi lại khi đã có bản tin cùng dữ liệu. Mỗi lần chạy mô hình đám mây có thể phát sinh phí của nhà cung cấp.

## Thành phần tái sử dụng

| Nguồn | Phần sử dụng |
|---|---|
| [AppStoreCat](https://github.com/appstorecat/appstorecat/tree/0a6df47f16bad24fe5af3b917392599480df7e5b) | Chuyển mô hình trending_charts và trending_chart_entries từ migration Laravel sang SQL cho SQLite/D1. |
| [Game Rank Reporter](https://github.com/cutelionkkk/Game_rank_Reporter/tree/7087cd5fc86ea5202c05552f95f5a880586ad4cd) | Chuyển logic so hai bảng, hạng cũ trừ hạng mới và độ sâu chung sang JavaScript. |
| [ASO Tracker](https://github.com/rileylgray/aso-tracker/tree/7a1e843f1d648b791459c4f486aa20422210ee7a) | Tái sử dụng hàm rankOf để tìm vị trí một ứng dụng trong kết quả. |
| [Google Play Scraper](https://github.com/facundoolano/google-play-scraper) | Tái sử dụng thân yêu cầu bảng và ánh xạ dữ liệu tìm kiếm, nhận xét. Bản nguồn kèm theo ghi version 10.1.4. |
| Giao diện TAKI | Giữ bộ CSS, font và icon đã duyệt. Frontend dữ liệu thực gọi API máy chủ. |

Bản sao các tệp tham chiếu và giấy phép MIT nằm ở `upstream/`. Font Inter và biểu tượng Lucide dùng theo giấy phép tại `src/Inter.txt` và `src/Lucide.txt`.

Lịch ASO dùng chung thời gian chờ theo cửa hàng. Nếu nguồn trả HTTP 429, các công việc còn lại được giữ để chạy lại sau thời điểm cho phép. Chạy `scripts/photo_campaign.py URL --status` để đọc số mẫu theo thị trường.

</details>
