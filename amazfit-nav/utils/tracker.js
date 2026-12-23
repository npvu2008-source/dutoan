// Phần tính toán thuần, không phụ thuộc đồng hồ, nên kiểm thử được bằng Node.

const EARTH_RADIUS_M = 6371000;
const toRad = (deg) => (deg * Math.PI) / 180;

export function distanceM(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function createTracker() {
  return { count: 0, last: null, speedKmh: 0, maxGapMs: 0 };
}

// Ghi nhận một điểm GPS hợp lệ. t tính bằng mili giây.
export function addFix(tracker, { lat, lon, t }) {
  const { last } = tracker;
  if (last) {
    const dt = t - last.t;
    // Hệ thống có thể gọi lại nhiều lần trong cùng một giây: bỏ qua để tốc độ không nhảy vọt.
    if (dt < 900) return tracker;
    tracker.maxGapMs = Math.max(tracker.maxGapMs, dt);
    tracker.speedKmh = (distanceM(last, { lat, lon }) / dt) * 3600;
  }
  tracker.last = { lat, lon, t };
  tracker.count += 1;
  return tracker;
}

export function formatDuration(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}p${String(s % 60).padStart(2, "0")}s` : `${s}s`;
}
