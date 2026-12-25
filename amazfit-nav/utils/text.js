export function formatDistance(m) {
  if (m < 1000) return `${Math.max(0, Math.round(m / 10) * 10)} m`;
  return `${(m / 1000).toFixed(1).replace(".", ",")} km`;
}

export function formatMinutes(seconds) {
  const minutes = Math.max(1, Math.round(seconds / 60));
  return minutes < 60 ? `${minutes} phút` : `${Math.floor(minutes / 60)} giờ ${minutes % 60} phút`;
}

const NUM = "(-?\\d{1,3}\\.\\d+)";
const COORD_PATTERNS = [
  new RegExp(`!3d${NUM}!4d${NUM}`), // ghim trên link Google Maps
  new RegExp(`[?&](?:q|query|ll|daddr|destination)=${NUM}(?:,|%2C)\\+?${NUM}`, "i"),
  new RegExp(`@${NUM},${NUM}`),
  new RegExp(`^\\s*${NUM}\\s*,\\s*${NUM}\\s*$`),
];

export function parseCoords(text) {
  for (const pattern of COORD_PATTERNS) {
    const found = pattern.exec(text);
    if (!found) continue;
    const lat = Number(found[1]);
    const lon = Number(found[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return { lat, lon };
  }
  return null;
}

// "Công ty = 123 Lê Lợi, Quận 1" -> tên hiển thị và địa chỉ cần tìm. Link có dấu "=" không bị tách.
export function parsePlace(input) {
  const text = input.trim();
  const split = /^([^=:/?]{1,40})=\s*(.+)$/.exec(text);
  const query = (split ? split[2] : text).trim();
  if (!query) return null;
  const coords = parseCoords(query);
  if (!coords && /^https?:\/\//i.test(query)) return null;
  const name = split ? split[1].trim() : coords ? `${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}` : query;
  return { name, query, ...(coords || {}) };
}
