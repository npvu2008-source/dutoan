// Đóng gói cho GTR 4. Chạy: npm install && npm run dong-goi
// Tạo cai-dat/dan-huong-gtr4.zpk (cài thử qua Developer Mode, có hạn dùng)
// và cai-dat/dan-huong-gtr4-store.zab (nộp lên cửa hàng Zepp).
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createRequire } = require("node:module");
const zeusRequire = createRequire(require.resolve("@zeppos/zeus-cli/package.json"));
const { start } = zeusRequire("@zeppos/zpm");
const JSZip = zeusRequire("jszip");

const GTR4_SOURCES = [7930112, 7930113, 7864577];
const project = path.resolve(__dirname, "..");
const outputDir = path.join(project, "cai-dat");

async function build(mode) {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "amazfit-nav-"));
  for (const name of ["app.js", "app.json", "assets", "page", "utils", "app-side", "setting", "package.json"]) {
    fs.cpSync(path.join(project, name), path.join(work, name), { recursive: true });
  }
  fs.symlinkSync(path.join(project, "node_modules"), path.join(work, "node_modules"), "junction");
  await start({
    path: work, buildMode: mode, targets: [], sources: GTR4_SOURCES,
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
  if (manifest.packageInfo.mode !== mode) throw new Error(`Gói không ở chế độ ${mode}`);
  if (!manifest.platforms.some((p) => p.deviceSource === GTR4_SOURCES[0])) throw new Error("Gói thiếu mã GTR 4");
  fs.mkdirSync(outputDir, { recursive: true });
  const [name, data] = mode === "preview"
    ? ["dan-huong-gtr4.zpk", zpk]
    : ["dan-huong-gtr4-store.zab", fs.readFileSync(path.join(dist, zabName))];
  fs.writeFileSync(path.join(outputDir, name), data);
  console.log(name, data.length, JSON.stringify(manifest.packageInfo), Object.keys(device.files).join(" "));
}

async function main() {
  await build("preview");
  await build("production");
}

main().then(() => process.exit(0), (error) => { console.error(error); process.exit(1); });
