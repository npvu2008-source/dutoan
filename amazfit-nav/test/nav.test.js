import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Zepp cho phép import không có đuôi .js, Node thì không.
registerHooks({
  resolve: (id, ctx, next) => next(/^\.\.?\/.*[^s]$|^\.\/geo$/.test(id) && !id.endsWith(".js") ? `${id}.js` : id, ctx),
});
const { decodePolyline, encodePolyline, distanceM } = await import("../utils/geo.js");
const { compactRoute } = await import("../utils/route.js");
const { createNavigator } = await import("../utils/navigator.js");
const { formatDistance, formatMinutes, parsePlace } = await import("../utils/text.js");

const M = 1 / 111195; // 1 mét theo vĩ độ
// Đi bắc 1000 m, rẽ phải đi đông 500 m.
const corner = { lat: 10 + 1000 * M, lon: 106 };
const line = [];
for (let i = 0; i <= 10; i++) line.push({ lat: 10 + i * 100 * M, lon: 106 });
const lonM = M / Math.cos((10 * Math.PI) / 180);
for (let i = 1; i <= 5; i++) line.push({ lat: corner.lat, lon: 106 + i * 100 * lonM });
const trip = {
  summary: { time: 150 },
  legs: [{
    shape: encodePolyline(line, 6),
    maneuvers: [
      { type: 1, begin_shape_index: 0 },
      { type: 8, begin_shape_index: 4 },
      { type: 10, begin_shape_index: 10, street_names: ["Lê Lợi"] },
      { type: 4, begin_shape_index: 15 },
    ],
  }],
};
const north = (m, side = 0) => ({ lat: 10 + m * M, lon: 106 + side * lonM });
const east = (m) => ({ lat: corner.lat, lon: 106 + m * lonM });

test("polyline mã hóa rồi giải mã không đổi", () => {
  const back = decodePolyline(encodePolyline(line, 6), 6);
  back.forEach((p, i) => assert.ok(distanceM(p, line[i]) < 0.2));
});

test("rút gọn giữ ngã rẽ, bỏ điểm thẳng hàng và động tác đi thẳng", () => {
  const r = compactRoute(trip);
  assert.equal(decodePolyline(r.shape, 5).length, 3);
  assert.deepEqual(r.turns.map((t) => [t.icon, t.at]), [["right", 1], ["arrive", 2]]);
});

test("báo xa, báo gần mỗi thứ một lần rồi báo đến nơi", () => {
  const nav = createNavigator(compactRoute(trip));
  const alerts = [];
  let last;
  for (let m = 0; m <= 1000; m += 10) { last = nav.update(north(m, 8)); if (last.alert) alerts.push([last.alert, last.turn.icon, m]); }
  for (let m = 10; m <= 490; m += 10) { last = nav.update(east(m)); if (last.alert) alerts.push([last.alert, last.turn.icon, 1000 + m]); }
  assert.deepEqual(alerts.map((a) => a.slice(0, 2)), [["far", "right"], ["near", "right"], ["far", "arrive"]]);
  assert.ok(Math.abs(alerts[0][2] - 800) <= 15 && Math.abs(alerts[1][2] - 950) <= 15, JSON.stringify(alerts));
  assert.equal(last.arrived, true);
});

test("lệch đường: cần 3 điểm liên tiếp, một điểm nhiễu không tính", () => {
  const nav = createNavigator(compactRoute(trip));
  nav.update(north(100));
  assert.equal(nav.update(north(110, 120)).offRoute, false);
  assert.equal(nav.update(north(120)).offRoute, false);
  nav.update(north(130, 100)); nav.update(north(130, 120));
  assert.equal(nav.update(north(130, 140)).offRoute, true);
});

test("đi ngược chiều lộ trình cũng tính là lệch", () => {
  const nav = createNavigator(compactRoute(trip));
  for (let m = 0; m <= 500; m += 20) nav.update(north(m));
  let r;
  for (let m = 500; m >= 340; m -= 20) r = nav.update(north(m));
  assert.equal(r.offRoute, true);
});

test("đọc điểm đến", () => {
  assert.deepEqual(parsePlace("Công ty = 1 Lê Lợi, Quận 1"), { name: "Công ty", query: "1 Lê Lợi, Quận 1" });
  assert.equal(parsePlace("10.7725, 106.6980").lon, 106.698);
  const link = parsePlace("Chợ = https://www.google.com/maps/place/X/@10.70,106.60,17z/data=!3d10.7725!4d106.6980");
  assert.deepEqual([link.name, link.lat, link.lon], ["Chợ", 10.7725, 106.698]);
  assert.equal(parsePlace("https://maps.google.com/?q=10.7725,106.6980").lat, 10.7725);
  assert.equal(parsePlace("https://maps.app.goo.gl/abc"), null);
  assert.equal(parsePlace("  "), null);
});

test("định dạng", () => {
  assert.equal(formatDistance(148), "150 m");
  assert.equal(formatDistance(1540), "1,5 km");
  assert.equal(formatMinutes(3900), "1 giờ 5 phút");
});

test("đường đi rồi quay đầu trên làn song song: không nhảy sang làn về", () => {
  const out = [north(0), north(600)];
  const path = [...out, north(600, -12), north(100, -12)];
  const nav = createNavigator({
    shape: encodePolyline(path, 5),
    seconds: 100,
    turns: [{ at: 1, icon: "uturn", name: "", exit: 0 }, { at: 3, icon: "arrive", name: "", exit: 0 }],
  });
  for (let m = 0; m <= 560; m += 10) {
    const r = nav.update(north(m, -9)); // GPS lệch hẳn về phía làn về
    assert.equal(r.turn.icon, "uturn", `tại ${m} m`);
    assert.equal(r.offRoute, false);
  }
});

test("hai ngã rẽ sát nhau được báo cùng lúc", () => {
  const nav = createNavigator({
    shape: encodePolyline([north(0), north(300), north(300, 20), north(600, 20)], 5),
    seconds: 60,
    turns: [{ at: 1, icon: "right", name: "", exit: 0 }, { at: 2, icon: "left", name: "", exit: 0 }, { at: 3, icon: "arrive", name: "", exit: 0 }],
  });
  assert.equal(nav.update(north(260)).then.icon, "left");
  assert.equal(nav.update(north(320, 20)).then, null);
});
