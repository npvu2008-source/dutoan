import test from "node:test";
import assert from "node:assert/strict";
import { addFix, createTracker, distanceM, formatDuration } from "../utils/tracker.js";

test("khoảng cách: 0,001 độ vĩ tuyến khoảng 111 m", () => {
  const d = distanceM({ lat: 10, lon: 106 }, { lat: 10.001, lon: 106 });
  assert.ok(Math.abs(d - 111.2) < 0.5, String(d));
});

test("tốc độ: 111 m trong 10 giây khoảng 40 km/h", () => {
  const t = createTracker();
  addFix(t, { lat: 10, lon: 106, t: 0 });
  addFix(t, { lat: 10.001, lon: 106, t: 10000 });
  assert.ok(Math.abs(t.speedKmh - 40) < 0.5, String(t.speedKmh));
  assert.equal(t.count, 2);
});

test("ghi khoảng ngắt dài nhất và bỏ qua điểm đến quá dày", () => {
  const t = createTracker();
  for (const ms of [0, 1000, 1200, 9000, 10000]) addFix(t, { lat: 10, lon: 106, t: ms });
  assert.equal(t.count, 4);
  assert.equal(t.maxGapMs, 8000);
});

test("định dạng thời gian", () => {
  assert.equal(formatDuration(9000), "9s");
  assert.equal(formatDuration(65000), "1p05s");
  assert.equal(formatDuration(-5), "0s");
});
