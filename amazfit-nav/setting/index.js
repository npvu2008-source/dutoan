import { parsePlace } from "../utils/text";

const MAX_PLACES = 10;

AppSettingsPage({
  build({ settingsStorage }) {
    const places = JSON.parse(settingsStorage.getItem("places") || "[]");
    const notice = settingsStorage.getItem("notice") || "";
    const save = (list, message) => {
      settingsStorage.setItem("places", JSON.stringify(list));
      settingsStorage.setItem("notice", message);
    };
    const line = (text, style) => Text({ paragraph: true, style }, text);

    const add = (value) => {
      const place = parsePlace(value);
      if (!place) return save(places, "Chưa đọc được. Hãy nhập địa chỉ hoặc tọa độ, không dùng link rút gọn.");
      if (places.length >= MAX_PLACES) return save(places, `Tối đa ${MAX_PLACES} điểm. Hãy xóa bớt.`);
      return save([...places, place], `Đã thêm: ${place.name}`);
    };

    return View({ style: { padding: "16px 20px" } }, [
      line("Điểm đến", { fontSize: "20px", fontWeight: "bold" }),
      View({ style: { background: "#14785a", color: "white", borderRadius: "24px", padding: "10px 16px", margin: "12px 0" } }, [
        TextInput({ label: "+ Thêm điểm đến", value: "", maxLength: 500, onChange: add }),
      ]),
      line("Ví dụ: Bến Nhà Rồng  |  Chợ = Chợ Bến Thành  |  Công trình = 10.7725, 106.6980", { fontSize: "13px", color: "#666" }),
      notice && line(notice, { fontSize: "14px", color: "#14785a", marginTop: "8px" }),
      ...places.map((place, index) =>
        View({ style: { display: "flex", flexDirection: "row", alignItems: "center", borderBottom: "1px solid #ddd", padding: "12px 0" } }, [
          View({ style: { flex: 1 } }, [
            line(place.name, { fontSize: "16px" }),
            place.query !== place.name && line(place.query.slice(0, 80), { fontSize: "12px", color: "#777" }),
          ]),
          Button({
            label: "Xóa",
            style: { fontSize: "13px", borderRadius: "16px", background: "#c5482f", color: "white" },
            onClick: () => save(places.filter((_, i) => i !== index), `Đã xóa: ${place.name}`),
          }),
        ]),
      ),
      line(
        "Điểm đi và điểm đến được gửi tới dịch vụ OpenStreetMap để tìm đường. Dữ liệu bản đồ © OpenStreetMap contributors (openstreetmap.org/copyright). Chỉ đường có thể sai, luôn theo biển báo thực tế.",
        { fontSize: "12px", color: "#777", marginTop: "20px" },
      ),
    ]);
  },
});
