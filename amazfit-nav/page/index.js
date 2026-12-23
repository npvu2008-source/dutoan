import * as hmUI from "@zos/ui";
import { px } from "@zos/utils";
import { showToast } from "@zos/interaction";
import { Geolocation, Vibrator, VIBRATOR_SCENE_DURATION, VIBRATOR_SCENE_STRONG_REMINDER } from "@zos/sensor";
import {
  setPageBrightTime,
  resetPageBrightTime,
  pauseDropWristScreenOff,
  resetDropWristScreenOff,
  pausePalmScreenOff,
  resetPalmScreenOff,
  setWakeUpRelaunch,
} from "@zos/display";
import { getSystemInfo } from "@zos/settings";
import { LocalStorage } from "@zos/storage";
import { addFix, createTracker, formatDuration } from "../utils/tracker";

const MAX_BRIGHT_MS = 2147483000;
const HEARTBEAT_TICKS = 5;
const GREEN = 0x35d07f;
const YELLOW = 0xffc233;

Page({
  onInit() {
    this.storage = new LocalStorage();
    this.geo = new Geolocation();
    this.vibrator = new Vibrator();
    this.tracker = createTracker();
    this.startedAt = Date.now();
    this.ticks = 0;
    this.strongNext = false;

    // Hệ thống thoát app khoảng 10 giây sau khi tắt màn hình.
    // So với lần ghi cuối để biết app đã vắng mặt bao lâu.
    const lastBeat = Number(this.storage.getItem("lastBeat", 0)) || 0;
    this.awayMs = lastBeat ? this.startedAt - lastBeat : 0;
    this.launches = (Number(this.storage.getItem("launches", 0)) || 0) + 1;
    this.storage.setItem("launches", this.launches);
    this.keepOn = this.storage.getItem("keepOn", "1") !== "0";

    setWakeUpRelaunch({ relaunch: true });
    this.applyKeepOn();
  },

  build() {
    const { osVersion, firmwareVersion, minAPI } = getSystemInfo();
    this.text(34, 26, 20, 0x9aa0a6, `OS ${osVersion} · API ${minAPI}`);
    this.text(60, 26, 20, 0x9aa0a6, `FW ${firmwareVersion}`);
    this.statusText = this.text(92, 44, 32, YELLOW, "Đang tìm GPS...");
    this.speedText = this.text(136, 74, 58, 0xffffff, "-- km/h");
    this.coordText = this.text(212, 30, 22, 0xffffff, "--");
    this.gpsText = this.text(244, 30, 22, 0xffffff, "");
    this.sessionText = this.text(276, 30, 22, 0xffffff, "");

    this.button(70, 316, 164, 62, "Rung", () => this.testVibration());
    this.drawKeepButton();
    this.button(150, 390, 180, 52, "Đặt lại", () => this.reset());

    this.onFix = () => {
      if (this.geo.getStatus() !== "A") return;
      const lat = Number(this.geo.getLatitude({ format: "DD" }));
      const lon = Number(this.geo.getLongitude({ format: "DD" }));
      if (!isFinite(lat) || !isFinite(lon)) return;
      addFix(this.tracker, { lat, lon, t: Date.now() });
    };
    this.geo.start();
    this.geo.onChange(this.onFix);

    this.timer = setInterval(() => this.tick(), 1000);
    this.render();
  },

  text(y, h, size, color, text) {
    return hmUI.createWidget(hmUI.widget.TEXT, {
      x: px(50),
      y: px(y),
      w: px(380),
      h: px(h),
      color,
      text_size: px(size),
      align_h: hmUI.align.CENTER_H,
      align_v: hmUI.align.CENTER_V,
      text,
    });
  },

  button(x, y, w, h, text, onClick) {
    return hmUI.createWidget(hmUI.widget.BUTTON, {
      x: px(x),
      y: px(y),
      w: px(w),
      h: px(h),
      radius: px(26),
      normal_color: 0x2a2d31,
      press_color: 0x50555c,
      text_size: px(24),
      color: 0xffffff,
      text,
      click_func: onClick,
    });
  },

  tick() {
    this.ticks += 1;
    if (this.ticks % HEARTBEAT_TICKS === 0) this.storage.setItem("lastBeat", Date.now());
    this.render();
  },

  render() {
    const { tracker } = this;
    const now = Date.now();
    const age = tracker.last ? now - tracker.last.t : 0;
    const live = this.geo.getStatus() === "A";
    this.statusText.setProperty(hmUI.prop.MORE, {
      text: live ? "GPS: có tín hiệu" : tracker.last ? "GPS: mất tín hiệu" : "Đang tìm GPS...",
      color: live ? GREEN : YELLOW,
    });
    this.setText(this.speedText, tracker.count > 1 && age < 5000 ? `${Math.round(tracker.speedKmh)} km/h` : "-- km/h");
    this.setText(this.coordText, tracker.last ? `${tracker.last.lat.toFixed(5)}, ${tracker.last.lon.toFixed(5)}` : "--");
    this.setText(
      this.gpsText,
      `Điểm ${tracker.count} · cách ${formatDuration(age)} · max ${formatDuration(Math.max(tracker.maxGapMs, age))}`,
    );
    this.setText(
      this.sessionText,
      `Chạy ${formatDuration(now - this.startedAt)} · mở ${this.launches} · vắng ${formatDuration(this.awayMs)}`,
    );
  },

  setText(widget, text) {
    widget.setProperty(hmUI.prop.TEXT, text);
  },

  testVibration() {
    // Bấm luân phiên hai kiểu để so sánh kiểu nào dễ nhận ra hơn khi đi xe máy.
    this.vibrator.stop();
    this.vibrator.start({ mode: this.strongNext ? VIBRATOR_SCENE_STRONG_REMINDER : VIBRATOR_SCENE_DURATION });
    showToast({ content: this.strongNext ? "Kiểu 2: nhắc mạnh" : "Kiểu 1: rung dài" });
    this.strongNext = !this.strongNext;
  },

  drawKeepButton() {
    if (this.keepButton) hmUI.deleteWidget(this.keepButton);
    const label = this.keepOn ? "Sáng: BẬT" : "Sáng: TẮT";
    this.keepButton = this.button(246, 316, 164, 62, label, () => this.toggleKeepOn());
  },

  applyKeepOn() {
    if (this.keepOn) {
      setPageBrightTime({ brightTime: MAX_BRIGHT_MS });
      pauseDropWristScreenOff({ duration: 0 });
      pausePalmScreenOff({ duration: 0 });
    } else {
      this.releaseScreen();
    }
  },

  releaseScreen() {
    resetPageBrightTime();
    resetDropWristScreenOff();
    resetPalmScreenOff();
  },

  toggleKeepOn() {
    this.keepOn = !this.keepOn;
    this.storage.setItem("keepOn", this.keepOn ? "1" : "0");
    this.applyKeepOn();
    this.drawKeepButton();
  },

  reset() {
    this.tracker = createTracker();
    this.startedAt = Date.now();
    this.awayMs = 0;
    this.launches = 1;
    this.storage.setItem("launches", 1);
    this.storage.setItem("lastBeat", this.startedAt);
    this.render();
  },

  onDestroy() {
    if (this.timer) clearInterval(this.timer);
    this.storage.setItem("lastBeat", Date.now());
    if (this.onFix) this.geo.offChange(this.onFix);
    this.geo.stop();
    this.vibrator.stop();
    this.releaseScreen();
  },
});
