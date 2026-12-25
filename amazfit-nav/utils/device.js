import * as hmUI from "@zos/ui";
import { px } from "@zos/utils";
import { Geolocation } from "@zos/sensor";
import { LocalStorage } from "@zos/storage";

export const GREEN = 0x35d07f;
export const YELLOW = 0xffc233;
export const WHITE = 0xffffff;
export const GREY = 0x9aa0a6;
const ROUTE_MAX_AGE_MS = 3 * 3600 * 1000;

export const storage = new LocalStorage();

export function text(x, y, w, h, size, color, value) {
  return hmUI.createWidget(hmUI.widget.TEXT, {
    x: px(x), y: px(y), w: px(w), h: px(h),
    color, text_size: px(size),
    align_h: hmUI.align.CENTER_H, align_v: hmUI.align.CENTER_V,
    text_style: hmUI.text_style.WRAP,
    text: value,
  });
}

export function button(x, y, w, h, label, onClick, color = 0x2a2d31) {
  return hmUI.createWidget(hmUI.widget.BUTTON, {
    x: px(x), y: px(y), w: px(w), h: px(h),
    radius: px(Math.min(30, h / 2)),
    normal_color: color, press_color: 0x50555c,
    text_size: px(26), color: WHITE, text: label,
    click_func: onClick,
  });
}

export function watchPosition(onFix) {
  const geo = new Geolocation();
  const listener = () => {
    if (geo.getStatus() !== "A") return;
    const lat = Number(geo.getLatitude({ format: "DD" }));
    const lon = Number(geo.getLongitude({ format: "DD" }));
    if (isFinite(lat) && isFinite(lon) && (lat || lon)) onFix({ lat, lon });
  };
  geo.onChange(listener);
  geo.start();
  return {
    restart: () => geo.start(),
    stop() {
      geo.offChange(listener);
      geo.stop();
    },
  };
}

export async function ask(page, method, params = {}) {
  const reply = await page.request({ method, params }, { timeout: 30000 });
  if (!reply || !reply.ok) throw new Error((reply && reply.error) || "Không có trả lời");
  return reply.data;
}

export function saveTrip(place, route) {
  storage.setItem("trip", JSON.stringify({ place, route, at: Date.now() }));
}

export function loadTrip() {
  const raw = storage.getItem("trip", "");
  if (!raw) return null;
  const trip = JSON.parse(raw);
  return Date.now() - trip.at < ROUTE_MAX_AGE_MS ? trip : null;
}

export function clearTrip() {
  storage.removeItem("trip");
}
