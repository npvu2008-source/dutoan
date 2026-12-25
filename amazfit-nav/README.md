# Dẫn hướng xe máy cho Amazfit GTR 4 (bản 0.2)

App trên đồng hồ: mũi tên rẽ, khoảng cách, tên đường, rung trước ngã rẽ, tự tìm lại đường khi đi lệch.
iPhone chỉ cần app Zepp. Bản đồ OpenStreetMap, không cần khóa API, không mất phí.

**Trạng thái:** đã chạy với đồng hồ giả lập và dữ liệu đường thật, **chưa chạy trên đồng hồ thật**.

## Dùng

1. Trong Zepp, mở trang cài đặt của app **Dan Huong**, bấm **+ Thêm điểm đến**. Nhận các dạng:
   - `Bến Nhà Rồng, Thành phố Hồ Chí Minh`
   - `Công trình = 10.7725, 106.6980` (tên riêng = tọa độ hoặc địa chỉ)
   - link Google Maps đầy đủ có tọa độ; không nhận link rút gọn `maps.app.goo.gl`
2. Trên đồng hồ, mở app, chờ GPS, chọn điểm đến.

| Rung | Ý nghĩa |
|---|---|
| 1 nhịp ngắn | Còn khoảng 200 m tới ngã rẽ, hoặc đang đi lệch |
| 1 nhịp dài | Sắp rẽ trái (khoảng 50 m) |
| 2 nhịp dài | Sắp rẽ phải (khoảng 50 m) |
| 3 nhịp dài | Vòng xoay, quay đầu hoặc đã đến nơi |

Cần iPhone có mạng khi tìm địa chỉ, tìm đường và tìm lại đường. Đang đi đúng đường thì không cần.

## Cài

- `cai-dat/dan-huong-gtr4-store.zab`: nộp lên cửa hàng Zepp (developer.zepp.com). Dành cho iPhone không có Developer Mode.
- `cai-dat/ma-qr.png`: quét trong Zepp > Developer Mode. Gói `.zpk` có hạn dùng, nhiều khả năng 48 giờ từ lúc đóng gói.

## Giới hạn

- Không có kẹt xe, giọng nói hay nền bản đồ. Dữ liệu ngõ hẻm, đường cấm có thể thiếu hoặc cũ.
- Màn hình phải sáng suốt chuyến đi nên tốn pin.
- Máy chủ Valhalla và Nominatim là dịch vụ công cộng, dùng hợp lý, có thể chậm hoặc ngừng.
  Điểm đi và điểm đến được gửi tới hai máy chủ này.

## Phát triển

```
npm install
npm test
npm run dong-goi
```
