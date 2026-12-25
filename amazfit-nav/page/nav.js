import * as hmUI from "@zos/ui";
import { px } from "@zos/utils";
import { Vibrator, VIBRATOR_SCENE_DURATION, VIBRATOR_SCENE_SHORT_STRONG } from "@zos/sensor";
import {
  pauseDropWristScreenOff, pausePalmScreenOff, resetDropWristScreenOff, resetPageBrightTime,
  resetPalmScreenOff, setPageBrightTime, setWakeUpRelaunch,
} from "@zos/display";
import { back } from "@zos/router";
import { BasePage } from "@zeppos/zml/base-page";
import { ask, button, clearTrip, GREEN, GREY, loadTrip, saveTrip, text, WHITE, watchPosition, YELLOW } from "../utils/device";
import { createNavigator } from "../utils/navigator";
import { formatDistance, formatMinutes } from "../utils/text";

const MAX_BRIGHT_MS = 2147483000;
const GPS_LOST_MS = 8000;
const GPS_RESTART_MS = 20000;
const REROUTE_GAP_MS = 15000;
const PULSE_GAP_MS = 900;
const TITLES = { uturn: "Quay đầu", arrive: "Điểm đến", straight: "Đi thẳng" };

const THEN = {
  left: "rẽ trái", right: "rẽ phải", "slight-left": "chếch trái", "slight-right": "chếch phải",
  "sharp-left": "ngoặt trái", "sharp-right": "ngoặt phải", uturn: "quay đầu",
  roundabout: "vào vòng xoay", arrive: "đến nơi", straight: "đi thẳng",
};

// Số nhịp rung khi sát ngã rẽ: 1 = trái, 2 = phải, 3 = vòng xoay, quay đầu hoặc đến nơi.
function pulsesFor(icon) {
  if (icon.indexOf("left") >= 0) return 1;
  if (icon.indexOf("right") >= 0) return 2;
  return 3;
}

Page(
  BasePage({
    state: { closed: false },

    onInit() {
      this.trip = loadTrip();
      this.navigator = this.trip && createNavigator(this.trip.route);
      this.vibrator = new Vibrator();
      this.pulseTimers = [];
      this.state.closed = false;
      this.openedAt = this.lastFixAt = this.lastRestartAt = Date.now();
      this.hasFix = this.arrived = this.rerouting = false;
      this.lastRerouteAt = 0;
      setPageBrightTime({ brightTime: MAX_BRIGHT_MS });
      pauseDropWristScreenOff({ duration: 0 });
      pausePalmScreenOff({ duration: 0 });
      setWakeUpRelaunch({ relaunch: true });
    },

    build() {
      this.icon = hmUI.createWidget(hmUI.widget.IMG, { x: px(175), y: px(36), src: "arrow/straight.png" });
      this.distance = text(60, 168, 360, 84, 72, WHITE, "--");
      this.street = text(40, 252, 400, 80, 30, WHITE, this.trip ? this.trip.place.name : "Chưa có lộ trình");
      this.summary = text(50, 336, 380, 34, 24, GREY, "");
      this.status = text(70, 370, 340, 32, 22, YELLOW, "Đang tìm GPS...");
      button(165, 408, 150, 48, "Dừng", () => this.finish(), 0x7a2a1c);
      if (!this.trip) return;
      this.gps = watchPosition((position) => this.onFix(position));
      this.timer = setInterval(() => this.checkGps(), 2000);
    },

    setStatus(message, color) {
      if (!this.state.closed) this.status.setProperty(hmUI.prop.MORE, { text: message, color });
    },

    checkGps() {
      const now = Date.now();
      if (this.arrived || now - this.lastFixAt < GPS_LOST_MS) return;
      this.setStatus(this.hasFix ? "Mất GPS" : "Đang tìm GPS...", YELLOW);
      if (now - this.lastFixAt > GPS_RESTART_MS && now - this.lastRestartAt > GPS_RESTART_MS) {
        this.lastRestartAt = now;
        this.gps.restart();
      }
    },

    onFix(position) {
      if (this.arrived || this.state.closed) return;
      this.lastFixAt = Date.now();
      this.hasFix = true;
      const step = this.navigator.update(position);
      if (step.arrived) return this.showArrived();
      if (step.offRoute) return this.reroute(position);
      this.show(step);
      if (step.alert === "far") this.vibrate(1, VIBRATOR_SCENE_SHORT_STRONG);
      if (step.alert === "near") this.vibrate(pulsesFor(step.turn.icon), VIBRATOR_SCENE_DURATION);
    },

    show({ turn, then, toTurn, left, secondsLeft }) {
      if (turn.icon !== this.shownIcon) {
        this.shownIcon = turn.icon;
        this.icon.setProperty(hmUI.prop.MORE, { x: px(175), y: px(36), src: `arrow/${turn.icon}.png` });
      }
      const title = turn.icon === "roundabout" ? `Vòng xoay, lối ra ${turn.exit || "?"}` : TITLES[turn.icon];
      this.distance.setProperty(hmUI.prop.TEXT, formatDistance(toTurn));
      this.street.setProperty(hmUI.prop.TEXT, [title, turn.name].filter(Boolean).join(": ") || "Đường không tên");
      this.summary.setProperty(hmUI.prop.TEXT, `Còn ${formatDistance(left)} · ${formatMinutes(secondsLeft)}`);
      this.setStatus(then ? `Rồi ${THEN[then.icon]}` : "Đúng đường", then ? WHITE : GREEN);
    },

    async reroute(position) {
      const now = Date.now();
      if (this.rerouting || now - this.lastRerouteAt < REROUTE_GAP_MS) return;
      this.rerouting = true;
      this.lastRerouteAt = now;
      this.setStatus("Lệch đường, đang tìm lại...", YELLOW);
      this.vibrate(1, VIBRATOR_SCENE_SHORT_STRONG);
      try {
        const route = await ask(this, "ROUTE", { from: position, to: this.trip.place });
        if (this.state.closed) return;
        this.trip.route = route;
        this.navigator = createNavigator(route);
        saveTrip(this.trip.place, route);
        this.setStatus("Đã có đường mới", GREEN);
      } catch (error) {
        this.setStatus("Lệch đường, chưa nối được iPhone", YELLOW);
      } finally {
        this.rerouting = false;
      }
    },

    showArrived() {
      this.arrived = true;
      clearTrip();
      this.icon.setProperty(hmUI.prop.MORE, { x: px(175), y: px(36), src: "arrow/arrive.png" });
      this.distance.setProperty(hmUI.prop.TEXT, "Đã đến");
      this.street.setProperty(hmUI.prop.TEXT, this.trip.place.name);
      this.summary.setProperty(hmUI.prop.TEXT, "");
      this.setStatus("", GREEN);
      this.vibrate(3, VIBRATOR_SCENE_DURATION);
      this.gps.stop();
      this.releaseScreen();
    },

    vibrate(times, mode) {
      this.stopVibration();
      for (let i = 0; i < times; i++) {
        this.pulseTimers.push(setTimeout(() => {
          this.vibrator.stop();
          this.vibrator.start({ mode });
        }, i * PULSE_GAP_MS));
      }
    },

    stopVibration() {
      this.pulseTimers.forEach((timer) => clearTimeout(timer));
      this.pulseTimers = [];
      this.vibrator.stop();
    },

    releaseScreen() {
      resetPageBrightTime();
      resetDropWristScreenOff();
      resetPalmScreenOff();
      setWakeUpRelaunch({ relaunch: false });
    },

    finish() {
      clearTrip();
      back();
    },

    onDestroy() {
      this.state.closed = true;
      if (this.timer) clearInterval(this.timer);
      if (this.gps && !this.arrived) this.gps.stop();
      this.stopVibration();
      resetPageBrightTime();
      resetDropWristScreenOff();
      resetPalmScreenOff();
    },
  }),
);
