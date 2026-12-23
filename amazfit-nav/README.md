# Dẫn hướng cho Amazfit GTR 4: bản thử số 1

Bản này **chưa chỉ đường**. Nó kiểm tra GPS, rung và việc giữ sáng màn hình trên đồng hồ thật.
Không dùng dịch vụ trả phí. Tọa độ chỉ hiện trên màn hình, không lưu và không gửi đi.

## Cài lên đồng hồ

1. Cài Node.js (bản LTS) từ nodejs.org trên máy tính.
2. Tải thư mục `amazfit-nav` về, mở Terminal / Command Prompt trong thư mục đó và chạy:

   ```
   npm install -g @zeppos/zeus-cli
   zeus login
   zeus preview
   ```

   Đăng nhập đúng tài khoản Zepp đang dùng trên iPhone. Nếu được hỏi, chọn GTR 4.
3. Trên iPhone, mở app Zepp > Hồ sơ > thiết bị GTR 4 > kéo xuống cuối > Developer Mode.
   Nếu không thấy mục này: Hồ sơ > Cài đặt > Giới thiệu, chạm 7 lần vào biểu tượng Zepp.
   Vị trí có thể khác tùy phiên bản app.
4. Quét mã QR hiện trên máy tính, rồi mở app **Dan Huong** trên đồng hồ.

## Thử nghiệm

Bấm nút khi đang dừng xe. Bấm **Đặt lại** trước mỗi lượt thử.

| Lượt | Cách thử | Cần ghi lại |
|---|---|---|
| 1 | Đứng ngoài trời thoáng | Mất bao lâu mới có tín hiệu GPS |
| 2 | Bấm **Rung** hai lần khi xe đang nổ máy | Kiểu 1 hay kiểu 2 dễ nhận ra hơn |
| 3 | **Sáng: BẬT**, chạy xe 10-15 phút | Dòng `Điểm`, `max`, `mở`, `vắng`, và % pin trước/sau |
| 4 | **Sáng: TẮT**, để màn hình tắt 1 phút rồi bật lại | `mở` có tăng không, `vắng` bao lâu |

- `max`: khoảng ngắt GPS dài nhất kể từ điểm đầu tiên. Khi đứng yên số này có thể tăng dù GPS không lỗi.
- `mở`: số lần app được mở. Tăng khi bạn không tự thoát nghĩa là hệ thống đã đóng app.
- `vắng`: thời gian app không chạy trước lần mở này.

## Kiểm thử phần tính toán

```
npm test
```
