# ClaudeLT – Claude trong AutoCAD LT

Yêu cầu: **AutoCAD LT 2024 trở lên, Windows**. LT 2023 trở về trước không chạy được AutoLISP; bản Mac và Web không hỗ trợ.

## Cài đặt

1. Chép cả thư mục này về máy, chạy `Cai-dat.cmd` (không cần quyền admin).
2. Dán API key tạo tại <https://platform.claude.com>. API tính phí theo lượng dùng, **tách riêng** gói Claude Pro/Max/Team. Bỏ qua bước này nếu chỉ dùng `CLAUDEKL`.
3. Trong AutoCAD LT: `APPLOAD` > Startup Suite > Contents > Add > chọn `%LOCALAPPDATA%\ClaudeLT\ClaudeLT.lsp`.
4. Mở lại AutoCAD LT, chọn **Always Load** nếu được hỏi.

## Lệnh

| Lệnh | Việc làm | Gọi Claude? |
|---|---|---|
| `CLAUDEKL` | Thống kê số lượng, chiều dài (m), diện tích (m2) theo layer và block, xuất Excel | Không, miễn phí |
| `CLAUDEBG` | Lập bảng báo giá nháp; khối lượng là công thức nối sang sheet KL, đơn giá để trống | Có |
| `CLAUDE` | Hỏi về đối tượng đang chọn, hoặc yêu cầu vẽ thêm / ghi chú (có hỏi xác nhận) | Có |
| `CLAUDENHAN` | Nhận kết quả nếu đã nhấn ESC lúc đang chờ | Không |

Ví dụ với `CLAUDE`:

- `Liệt kê các phòng và diện tích, phòng nào thiếu ghi chú vật liệu?`
- `Ghi diện tích m2 vào giữa từng phòng, chữ cao 200`

Ví dụ ghi chú với `CLAUDEBG`: `tường cao 2.8m, trần thạch cao toàn bộ, sơn 3 lớp`

## Cần biết khi dùng số liệu

- Khối lượng do phần mềm đo, Claude chỉ gom và đặt tên hạng mục. Vẫn phải soát lại trước khi gửi khách.
- Vẽ cả hatch lẫn đường bao cho cùng một vùng sẽ ra **2 dòng**; chỉ dùng một.
- Không trừ lỗ cửa. Không đo hình nằm **bên trong** block/xref, chỉ đếm số block.
- Layer tắt hoặc đóng băng bị bỏ qua. Đối tượng không đo được sẽ có cảnh báo.
- Đơn vị lấy theo lệnh `UNITS` (mm, cm, dm, m). Chưa đặt đơn vị thì tính theo mm và có cảnh báo.
- Claude không nhìn thấy hình bản vẽ, chỉ nhận chữ, tọa độ và kích thước.
- Mỗi lần gọi `CLAUDE` là một câu hỏi độc lập, không nhớ câu trước.

## An toàn dữ liệu

- `CLAUDE` và `CLAUDEBG` gửi tên file, layer, chữ, tọa độ của các đối tượng được chọn tới API Anthropic. Kiểm tra quy định bảo mật của khách hàng trước khi dùng.
- API key được mã hóa theo tài khoản Windows. File trao đổi nằm trong `%LOCALAPPDATA%\ClaudeLT\jobs`, tự xóa sau 7 ngày.
- Claude không sửa hay xóa được đối tượng có sẵn, chỉ thêm hình trên layer `CLAUDE_*`. Dữ liệu trả về không bao giờ được chạy như mã lệnh. Gõ `U` để hủy.

## Đổi model

Sửa `%LOCALAPPDATA%\ClaudeLT\config.json`. Giá tham khảo tháng 12/2026, USD cho 1 triệu token vào / ra:

| `model` | Giá | Ưu điểm | Nhược điểm |
|---|---|---|---|
| `claude-opus-5-6` (mặc định) | 4 / 20 | Suy luận tốt nhất trong ba lựa chọn | Đắt nhất |
| `claude-sonnet-5-6` | 2 / 10 | Rẻ bằng nửa | Kém hơn với bản vẽ phức tạp |
| `claude-haiku-5-5` | 0.10 / 0.50 | Rất rẻ, nhanh | Chỉ hợp câu hỏi đơn giản |

`effort`: `low`, `medium`, `high` (càng cao càng kỹ, càng tốn).

## Sự cố

| Hiện tượng | Xử lý |
|---|---|
| `Khong tu chay duoc tro ly`, hoặc chờ mãi không có kết quả | Mở `%LOCALAPPDATA%\ClaudeLT\Tro-ly-chay-nen.cmd` và để cửa sổ đó mở |
| Không kết nối được API | Nhờ IT mở `api.anthropic.com` |
| Đổi API key | Chạy lại `Cai-dat.cmd` |
| Lỗi khác | Xem `loi.txt` trong thư mục con mới nhất của `jobs` |
