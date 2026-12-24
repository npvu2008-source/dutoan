// Đóng gói bản cài thử cho GTR 4 (chế độ preview, có hạn dùng ghi trong gói).
// Chạy: NODE_PATH=<thư mục node_modules có @zeppos/zeus-cli> node tools/dong-goi.cjs
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createRequire } = require("node:module");
const zeusRequire = createRequire(require.resolve("@zeppos/zeus-cli/package.json"));
const { start } = zeusRequire("@zeppos/zpm");
const JSZip = zeusRequire("jszip");

const GTR4_SOURCES = [7930112, 7930113, 7864577];
const project = path.resolve(__dirname, "..");
const output = path.join(project, "cai-dat", "dan-huong-gtr4.zpk");

async function main() {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "amazfit-nav-"));
  for (const name of ["app.js", "app.json", "assets", "page", "utils"]) {
    fs.cpSync(path.join(project, name), path.join(work, name), { recursive: true });
  }
  await start({
    path: work, buildMode: "preview", targets: [], sources: GTR4_SOURCES,
    jsc: "bin", png2vg: true, resize: true, prune: false, compress: false, ip: false,
  });
  const dist = path.join(work, "dist");
  const zabName = fs.readdirSync(dist).find((name) => name.endsWith(".zab"));
  const zab = await JSZip.loadAsync(fs.readFileSync(path.join(dist, zabName)));
  const names = Object.keys(zab.files).filter((name) => name.endsWith(".zpk"));
  if (names.length !== 1) throw new Error(`Cần đúng 1 gói cho GTR 4, có ${names.length}`);
  const zpk = await zab.file(names[0]).async("nodebuffer");
  const device = await JSZip.loadAsync(await (await JSZip.loadAsync(zpk)).file("device.zip").async("nodebuffer"));
  const manifest = JSON.parse(await device.file("app.json").async("string"));
  if (manifest.packageInfo.mode !== "preview") throw new Error("Gói không ở chế độ preview");
  if (!manifest.platforms.some((p) => p.deviceSource === GTR4_SOURCES[0])) throw new Error("Gói thiếu mã GTR 4");
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, zpk);
  console.log(output, zpk.length, JSON.stringify(manifest.packageInfo), Object.keys(device.files).join(" "));
}

main().then(() => process.exit(0), (error) => { console.error(error); process.exit(1); });
