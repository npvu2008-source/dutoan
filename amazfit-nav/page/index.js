import * as hmUI from "@zos/ui";
import { setPageBrightTime, resetPageBrightTime } from "@zos/display";
import { push } from "@zos/router";
import { BasePage } from "@zeppos/zml/base-page";
import { ask, button, clearTrip, GREEN, GREY, loadTrip, saveTrip, storage, text, WHITE, watchPosition, YELLOW } from "../utils/device";

const LIST_BRIGHT_MS = 120000;

Page(
  BasePage({
    state: { widgets: [], position: null, pending: null, busy: false, closed: false },

    onInit() {
      Object.assign(this.state, { widgets: [], position: null, pending: null, busy: false, closed: false });
      setPageBrightTime({ brightTime: LIST_BRIGHT_MS });
    },

    build() {
      text(90, 30, 300, 44, 32, WHITE, "Dẫn hướng");
      this.gpsText = text(90, 74, 300, 30, 22, YELLOW, "Đang tìm GPS...");
      this.statusText = text(60, 106, 360, 62, 22, GREY, "Đang tải điểm đến...");
      this.gps = watchPosition((position) => {
        this.state.position = position;
        this.gpsText.setProperty(hmUI.prop.MORE, { text: "GPS sẵn sàng", color: GREEN });
        const { pending } = this.state;
        this.state.pending = null;
        if (pending) this.startRoute(pending);
      });
      this.showPlaces(JSON.parse(storage.getItem("places", "[]")));
      this.loadPlaces();
    },

    say(message) {
      if (!this.state.closed) this.statusText.setProperty(hmUI.prop.TEXT, message);
    },

    async loadPlaces() {
      try {
        const places = await ask(this, "PLACES");
        if (this.state.closed) return;
        storage.setItem("places", JSON.stringify(places));
        // Người dùng có thể đã chọn điểm từ danh sách lưu sẵn trong lúc chờ.
        if (this.state.busy || this.state.pending) return;
        this.showPlaces(places);
        this.say(places.length ? "Chọn điểm đến" : "Thêm điểm đến trong Zepp trên iPhone");
      } catch (error) {
        this.say("Chưa nối được iPhone. Hãy mở app Zepp.");
      }
    },

    showList(items) {
      this.state.widgets.forEach((widget) => hmUI.deleteWidget(widget));
      this.state.widgets = items.map(({ label, onClick, color }, i) => button(60, 176 + i * 84, 360, 72, label, onClick, color));
      // Khoảng trống cuối để cuộn hết danh sách trên màn hình tròn.
      this.state.widgets.push(text(60, 176 + items.length * 84, 360, 90, 20, GREY, "© OpenStreetMap"));
    },

    showPlaces(places) {
      const items = places.map((place) => ({ label: place.name.slice(0, 44), onClick: () => this.choose(place) }));
      const trip = loadTrip();
      if (trip) items.unshift({ label: `Tiếp tục: ${trip.place.name}`.slice(0, 44), color: 0x14785a, onClick: () => push({ url: "page/nav" }) });
      items.push({ label: "Tải lại", onClick: () => { this.say("Đang tải..."); this.loadPlaces(); } });
      this.showList(items);
    },

    async choose(place) {
      if (this.state.busy) return;
      if (place.lat !== undefined) return this.startRoute(place);
      this.state.busy = true;
      this.say("Đang tìm địa chỉ...");
      try {
        const found = await ask(this, "SEARCH", { query: place.query, near: this.state.position });
        if (this.state.closed) return;
        if (!found.length) {
          this.say("Không thấy địa chỉ. Hãy nhập rõ hơn hoặc dùng tọa độ.");
          return;
        }
        this.say("Chọn đúng địa chỉ");
        const items = found.map((spot) => ({
          label: spot.label,
          onClick: () => {
            if (this.state.busy) return;
            ask(this, "SAVE_COORDS", { query: place.query, lat: spot.lat, lon: spot.lon }).catch(() => {});
            this.startRoute({ ...place, lat: spot.lat, lon: spot.lon });
          },
        }));
        items.push({ label: "Quay lại", onClick: () => this.loadPlaces() });
        this.showList(items);
      } catch (error) {
        this.say(`Lỗi tìm địa chỉ: ${error.message}`);
      } finally {
        this.state.busy = false;
      }
    },

    async startRoute(place) {
      if (this.state.busy) return;
      if (!this.state.position) {
        this.state.pending = place;
        this.say("Chờ GPS, hãy ra chỗ thoáng...");
        return;
      }
      this.state.busy = true;
      this.say(`Đang tìm đường tới ${place.name}...`);
      try {
        const route = await ask(this, "ROUTE", { from: this.state.position, to: place });
        if (this.state.closed) return;
        clearTrip();
        saveTrip(place, route);
        push({ url: "page/nav" });
      } catch (error) {
        this.say(`Không tìm được đường: ${error.message}`);
      } finally {
        this.state.busy = false;
      }
    },

    onDestroy() {
      this.state.closed = true;
      if (this.gps) this.gps.stop();
      resetPageBrightTime();
    },
  }),
);
