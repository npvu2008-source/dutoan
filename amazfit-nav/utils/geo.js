const EARTH_RADIUS_M = 6371000;
const RAD = Math.PI / 180;

export function distanceM(a, b) {
  const dLat = (b.lat - a.lat) * RAD;
  const dLon = (b.lon - a.lon) * RAD;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

// Chiếu điểm p lên đoạn a-b (mặt phẳng cục bộ, đủ chính xác cho đoạn dài vài km).
export function projectOnSegment(p, a, b) {
  const kx = EARTH_RADIUS_M * RAD * Math.cos(p.lat * RAD);
  const ky = EARTH_RADIUS_M * RAD;
  const ax = (a.lon - p.lon) * kx;
  const ay = (a.lat - p.lat) * ky;
  const dx = (b.lon - a.lon) * kx;
  const dy = (b.lat - a.lat) * ky;
  const len2 = dx * dx + dy * dy;
  const f = len2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
  const x = ax + f * dx;
  const y = ay + f * dy;
  return { f, dist: Math.sqrt(x * x + y * y) };
}

export function decodePolyline(text, precision) {
  const scale = 10 ** precision;
  const points = [];
  let i = 0;
  let lat = 0;
  let lon = 0;
  const next = () => {
    let shift = 0;
    let value = 0;
    let byte;
    do {
      byte = text.charCodeAt(i++) - 63;
      value |= (byte & 31) << shift;
      shift += 5;
    } while (byte >= 32);
    return value & 1 ? ~(value >> 1) : value >> 1;
  };
  while (i < text.length) {
    lat += next();
    lon += next();
    points.push({ lat: lat / scale, lon: lon / scale });
  }
  return points;
}

export function encodePolyline(points, precision) {
  const scale = 10 ** precision;
  let out = "";
  let lat = 0;
  let lon = 0;
  const put = (delta) => {
    let v = delta < 0 ? ~(delta << 1) : delta << 1;
    while (v >= 32) {
      out += String.fromCharCode((32 | (v & 31)) + 63);
      v >>= 5;
    }
    out += String.fromCharCode(v + 63);
  };
  for (const p of points) {
    const y = Math.round(p.lat * scale);
    const x = Math.round(p.lon * scale);
    put(y - lat);
    put(x - lon);
    lat = y;
    lon = x;
  }
  return out;
}
