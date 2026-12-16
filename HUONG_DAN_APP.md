# Hướng dẫn sửa app Dự Toán – Minh Chương (dành cho ChatGPT / Codex)

> Bản giải thích cho người. Bản chỉ dẫn gọn để dán vào ChatGPT nằm ở file `GPT_SUA_APP.md`.

---

## 1. App được tổ chức thế nào

App có **2 phần nằm ở 2 nơi khác nhau**:

| Phần | Nằm ở đâu | Gồm những gì | Có hay phải sửa không |
|---|---|---|---|
| **Trang khởi động** | GitHub repo `npvu2008-source/dutoan`, chạy bằng GitHub Pages | `index.html`, `manifest.json`, các icon | **Hiếm khi.** Chỉ sửa khi đổi link API hoặc đổi tên/icon app |
| **App chính** (giao diện, tính toán, dữ liệu) | **Google Apps Script**, gắn với Google Sheet dự toán | Các file `.gs` (máy chủ) và `.html` (giao diện) | **Có.** Hầu hết lỗi và tính năng nằm ở đây |

**Quan trọng:** repo GitHub **không chứa code app chính**. Muốn sửa lỗi tính toán, xuất Excel hay giao diện thì phải lấy code từ Apps Script (xem mục 3).

### Cách trang khởi động hoạt động (`index.html`)

1. Biến `API` chứa link Ứng dụng web Apps Script (dạng `https://script.google.com/macros/s/.../exec`).
2. Hàm `goi(fn, args)` gửi `POST` tới `API` với nội dung `{"fn": "<tên hàm>", "args": [...]}`.
   - Máy chủ phải trả về `{"ok": true, "data": ...}` khi thành công, hoặc `{"ok": false, "loi": "<thông báo>"}` khi lỗi.
3. Khi mở trang, app gọi `goi('giaoDien')`. Máy chủ trả về **toàn bộ HTML giao diện**, trang khởi động chép CSS, HTML và script vào trang rồi chạy.
4. `window.google.script.run` được **giả lập**: code giao diện vẫn viết kiểu Apps Script quen thuộc
   `google.script.run.withSuccessHandler(f).withFailureHandler(g).tenHam(a, b)`
   và lời gọi này được chuyển thành `goi('tenHam', [a, b])`.

### Những quy ước KHÔNG được phá vỡ

- Định dạng gửi `{fn, args}` và định dạng trả về `{ok, data, loi}`.
- Phải có hàm `giaoDien` trên máy chủ, trả về chuỗi HTML.
- Hàm `doPost(e)` bên Apps Script là nơi nhận `fn` và gọi đúng hàm. Thêm hàm mới mà giao diện cần gọi thì phải để `doPost` gọi được hàm đó (theo cách code hiện tại đang làm, ví dụ danh sách hàm được phép).
- Giao diện, thông báo và tên biến mới viết bằng **tiếng Việt**, theo phong cách code sẵn có (ví dụ `goi`, `chay`, `loi`).
- App đăng nhập bằng **mật khẩu Web**. Không đưa mật khẩu hay dữ liệu khách hàng vào code hoặc repo.

---

## 2. Nhờ ChatGPT sửa: mẫu câu lệnh

Sau khi dán file hướng dẫn này, dán thêm **code của file liên quan** rồi viết yêu cầu theo mẫu:

```
Lỗi / yêu cầu: <mô tả ngắn, ví dụ: Xuất Excel bị lệch cột Đơn giá sang cột G>
Mong muốn: <ví dụ: Cột F là Đơn giá, định dạng #,##0, cột G là Thành tiền>
Cách tái hiện: <bấm nút nào, ở màn hình nào, với dự án nào>
File liên quan: <ví dụ: XuatExcel.gs, GiaoDien.html>

Yêu cầu khi trả lời:
- Chỉ sửa đúng phần cần sửa, giữ nguyên quy ước ở mục 1.
- Trả về NGUYÊN hàm (hoặc nguyên file nếu ngắn) đã sửa, ghi rõ tên file.
- Giải thích ngắn gọn đã sửa gì và vì sao.
- Nếu cần thêm file khác để hiểu thì hỏi lại, đừng đoán.
```

**Mẹo:**
- Mỗi lần chỉ nhờ sửa **một lỗi**. Sửa xong, kiểm tra xong rồi mới sang lỗi tiếp theo.
- Chưa biết lỗi nằm ở file nào thì dán danh sách tên file và tên các hàm chính, để ChatGPT chỉ ra file cần xem.

---

## 3. Hai cách đưa code app chính cho ChatGPT

### Cách A – Chép tay (dễ, dùng ngay được)

1. Mở Google Sheet dự toán, vào **Tiện ích mở rộng → Apps Script**.
2. Mở file cần sửa, chép code và dán vào ChatGPT cùng mẫu câu lệnh ở mục 2.
3. ChatGPT trả code đã sửa thì dán đè vào đúng chỗ, bấm **Lưu** (Ctrl+S).
4. **Triển khai lại** theo mục 4.

| Ưu điểm | Nhược điểm |
|---|---|
| Không cần cài gì, ChatGPT gói nào cũng dùng được | Phải chép qua lại bằng tay. ChatGPT chỉ thấy phần được dán. Không lưu được lịch sử thay đổi |

### Cách B – Đồng bộ Apps Script lên GitHub rồi dùng Codex (gọn hơn về lâu dài)

Làm một lần trên máy tính có cài Node.js:

```bash
npm install -g @google/clasp
clasp login                     # đăng nhập tài khoản Google chứa Apps Script
cd dutoan                       # thư mục repo đã clone về máy
mkdir apps-script && cd apps-script
clasp clone <SCRIPT_ID>         # Script ID: Apps Script → Cài đặt dự án → Mã tập lệnh
git add . && git commit -m "Đưa code Apps Script vào repo" && git push
```

Từ đó, mỗi lần sửa:
1. Vào **chatgpt.com → Codex** (đã kết nối GitHub với repo `npvu2008-source/dutoan`) và gõ yêu cầu theo mẫu mục 2. Ghi rõ: *"Code app chính nằm trong thư mục `apps-script/`"*.
2. Codex sửa xong sẽ tạo pull request. Xem lại thay đổi rồi bấm **merge**.
3. Trên máy: `git pull`, sau đó `cd apps-script && clasp push` để đẩy code lên Apps Script.
4. **Triển khai lại** theo mục 4.

| Ưu điểm | Nhược điểm |
|---|---|
| Codex thấy toàn bộ code nên sửa chính xác hơn. Có lịch sử thay đổi, quay lại bản cũ được | Phải cài Node.js và clasp, gõ vài lệnh. Phải nhớ `clasp push` sau mỗi lần merge |

> Không sửa trực tiếp trên Apps Script khi đang dùng cách B. Nếu lỡ sửa, chạy `clasp pull` rồi commit lên GitHub trước khi nhờ Codex sửa tiếp, kẻo hai bên ghi đè nhau.

---

## 4. Triển khai lại sau khi sửa (bắt buộc)

Bấm Lưu trong Apps Script **chưa đủ**, link `/exec` vẫn chạy bản cũ cho đến khi triển khai lại.

1. Trong Apps Script: **Triển khai → Quản lý các bản triển khai**.
2. Chọn bản triển khai Ứng dụng web hiện có, bấm **biểu tượng bút chì (Chỉnh sửa)**.
3. Ở mục **Phiên bản** chọn **Phiên bản mới**, bấm **Triển khai**.

→ Cách này **giữ nguyên link `/exec`**, không phải sửa `index.html`.

**Không** bấm "Bản triển khai mới" (New deployment). Làm vậy sẽ tạo link mới, và khi đó phải sửa biến `API` trong `index.html` rồi push lên GitHub.

---

## 5. Kiểm tra sau khi sửa

- [ ] Mở app trên máy tính và điện thoại, đăng nhập bình thường.
- [ ] Chạy lại đúng thao tác bị lỗi, xác nhận đã hết lỗi.
- [ ] Thử nhanh các chức năng chính: mở dự án, sửa một dòng, tính tổng, **xuất Excel/PDF**.
- [ ] Nếu app báo "Không mở được…": mở Apps Script → **Lần thực thi** để xem lỗi, rồi dán thông báo lỗi cho ChatGPT.
- [ ] Nếu hỏng nặng: **Quản lý các bản triển khai → Chỉnh sửa → chọn lại phiên bản cũ** để khôi phục ngay.

---

## 6. Khi nào nên quay lại Claude

- Lập hoặc sửa báo giá theo các mẫu đã có: FV, Marou, khái toán.
- Bóc khối lượng từ bản vẽ DXF.
- ChatGPT/Codex sửa nhiều lần vẫn chưa được. Khi đó báo cho Claude biết **file nào đã bị GPT sửa**.
