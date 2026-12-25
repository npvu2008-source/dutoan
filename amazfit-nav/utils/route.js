// Chạy trên iPhone: rút gọn kết quả của Valhalla để gửi qua Bluetooth.
import { decodePolyline, encodePolyline, projectOnSegment } from "./geo";

const MAX_POINTS = 1200;

// Mã động tác của Valhalla -> tên hình mũi tên. Mã không có ở đây là "cứ đi tiếp", không cần báo.
const ICONS = {
  4: "arrive", 5: "arrive", 6: "arrive",
  9: "slight-right", 10: "right", 11: "sharp-right", 12: "uturn", 13: "uturn",
  14: "sharp-left", 15: "left", 16: "slight-left",
  18: "slight-right", 19: "slight-left", 20: "slight-right", 21: "slight-left",
  23: "slight-right", 24: "slight-left", 26: "roundabout",
  28: "straight", 37: "slight-right", 38: "slight-left",
};

function simplify(points, keep, toleranceM) {
  const kept = points.map((_, i) => keep.has(i));
  const anchors = [...keep].sort((a, b) => a - b);
  const stack = [];
  for (let i = 1; i < anchors.length; i++) stack.push([anchors[i - 1], anchors[i]]);
  while (stack.length) {
    const [from, to] = stack.pop();
    let worst = toleranceM;
    let at = -1;
    for (let i = from + 1; i < to; i++) {
      const { dist } = projectOnSegment(points[i], points[from], points[to]);
      if (dist > worst) {
        worst = dist;
        at = i;
      }
    }
    if (at >= 0) {
      kept[at] = true;
      stack.push([from, at], [at, to]);
    }
  }
  return kept;
}

export function compactRoute(trip) {
  const leg = trip.legs[0];
  const points = decodePolyline(leg.shape, 6);
  const turns = leg.maneuvers
    .filter((m) => ICONS[m.type])
    .map((m) => ({
      at: Math.min(m.begin_shape_index, points.length - 1),
      icon: ICONS[m.type],
      name: (m.street_names || m.begin_street_names || [])[0] || "",
      exit: m.roundabout_exit_count || 0,
    }));
  const keep = new Set([0, points.length - 1, ...turns.map((t) => t.at)]);
  let kept;
  let tolerance = 4;
  do {
    kept = simplify(points, keep, tolerance);
    tolerance *= 2;
  } while (tolerance < 200 && kept.filter(Boolean).length > MAX_POINTS);

  const newIndex = [];
  const shape = [];
  points.forEach((p, i) => {
    newIndex[i] = shape.length;
    if (kept[i]) shape.push(p);
  });
  return {
    shape: encodePolyline(shape, 5),
    turns: turns.map((t) => ({ ...t, at: newIndex[t.at] })),
    seconds: Math.round(trip.summary.time),
  };
}
