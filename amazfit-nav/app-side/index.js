// Phần chạy trong app Zepp trên iPhone: giữ danh sách điểm đến và gọi dịch vụ OpenStreetMap.
import { BaseSideService, settingsLib } from "@zeppos/zml/base-side";
import { compactRoute } from "../utils/route";

const SEARCH_URL = "https://nominatim.openstreetmap.org/search";
const ROUTE_URL = "https://valhalla1.openstreetmap.de/route";
const SEARCH_SPAN_DEG = 0.5;

function getPlaces() {
  return JSON.parse(settingsLib.getItem("places") || "[]");
}

async function getJson(url) {
  const response = await fetch({ url, method: "GET", headers: { "User-Agent": "DanHuongGTR4/0.2" } });
  // Valhalla trả 400 khi không có đường nối được hai điểm.
  if (response.status === 400) throw new Error("không có đường xe máy tới điểm này");
  if (response.status === 429) throw new Error("dịch vụ đang bận, thử lại sau ít phút");
  if (response.status && response.status !== 200) throw new Error(`HTTP ${response.status}`);
  return typeof response.body === "string" ? JSON.parse(response.body) : response.body;
}

async function search({ query, near }) {
  let url = `${SEARCH_URL}?format=jsonv2&limit=5&countrycodes=vn&accept-language=vi&q=${encodeURIComponent(query)}`;
  if (near) {
    const d = SEARCH_SPAN_DEG;
    url += `&viewbox=${near.lon - d},${near.lat + d},${near.lon + d},${near.lat - d}`;
  }
  const found = await getJson(url);
  return found.map((item) => ({
    label: item.display_name.split(", ").slice(0, 3).join(", ").slice(0, 44),
    lat: Number(item.lat),
    lon: Number(item.lon),
  }));
}

async function findRoute({ from, to }) {
  const request = {
    locations: [
      { lat: from.lat, lon: from.lon },
      { lat: to.lat, lon: to.lon },
    ],
    costing: "motor_scooter",
    units: "kilometers",
    language: "vi-VN",
  };
  const { trip } = await getJson(`${ROUTE_URL}?json=${encodeURIComponent(JSON.stringify(request))}`);
  return compactRoute(trip);
}

function saveCoords({ query, lat, lon }) {
  const places = getPlaces().map((p) => (p.query === query ? { ...p, lat, lon } : p));
  settingsLib.setItem("places", JSON.stringify(places));
}

async function handle({ method, params }) {
  if (method === "PLACES") return getPlaces();
  if (method === "SEARCH") return search(params);
  if (method === "ROUTE") return findRoute(params);
  if (method === "SAVE_COORDS") return saveCoords(params) || true;
  throw new Error(`Không hỗ trợ ${method}`);
}

AppSideService(
  BaseSideService({
    onInit() {},
    onRun() {},
    onDestroy() {},
    onRequest(req, reply) {
      handle(req).then(
        (data) => reply(null, { ok: true, data }),
        (error) => reply(null, { ok: false, error: String((error && error.message) || error) }),
      );
    },
  }),
);
