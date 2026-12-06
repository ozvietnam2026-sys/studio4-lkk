// Cổng máy soát chốt không điều kiện. node kiem.mjs <N> [--tep <đường dẫn jsonl>] [--vai doc|pb|chot]   |   node kiem.mjs --tu-thu
// Mặc định: --vai doc, tệp ket-qua/phan-N.jsonl; pb → phan-bien/phan-N.jsonl; chot → chot/phan-N.jsonl.
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const GOC = path.dirname(fileURLToPath(import.meta.url));
const chuan = (s) => String(s ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
const DONG = /^gemini-4-(argon|neon|hydrogen|carbon)$/;
const dongCua = (m) => String(m).split("-")[2];
export function kiem(dauVao, cau, dong, vai = "doc") {
  const loi = []; const L = (id, s) => loi.push((id ?? "?") + ": " + s);
  const mucs = new Map(dauVao.muc.map((m) => [m.id, m])); const thay = new Set();
  const trongGoi = (m) => { const ids = new Set(); const di = (o) => { if (Array.isArray(o)) return o.forEach(di); if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if (typeof v === "string" && /^bieu:\d+$/.test(v)) ids.add(v); else di(v); } };
    for (const k of Object.values(m.goi)) di(dauVao.goi[k]); di(m.dong6); di(m.dong8); return ids; };
  const kiemDoc = (x, m, ten) => {
    const k = x.ketLuan;
    if (!["GIU", "CAN_DIEU_KIEN", "SAI_NHOM"].includes(k)) return L(x.id, ten + "ketLuan sai: " + k);
    if (!Array.isArray(x.trich) || !x.trich.length) L(x.id, ten + "thiếu trich");
    for (const t of x.trich || []) {
      const g = cau[t.id]; if (g == null) { L(x.id, ten + "trich id không có trong gói: " + t.id); continue; }
      if (!chuan(t.cau) || !chuan(g).includes(chuan(t.cau))) L(x.id, ten + "trich không phải nguyên văn của " + t.id);
    }
    if (!chuan(x.lyDo)) L(x.id, ten + "thiếu lyDo");
    const ma = m.chot.ma;
    if (k === "GIU") {
      if (x.bacDung != null) L(x.id, ten + "GIU thì bacDung = null");
      const c = [].concat(x.chuTrongTen || []); const nguon = chuan(m.ten || "").toLowerCase();
      if (!c.length || c.some((s) => !chuan(s) || !nguon.includes(chuan(s).toLowerCase()))) L(x.id, ten + "GIU phải có chuTrongTen là chữ nguyên văn trong TÊN (không lấy từ moTa)");
    } else {
      if (![4, 6, 8].includes(x.bacDung)) L(x.id, ten + "bacDung phải là 4|6|8");
      if (k === "CAN_DIEU_KIEN") { if (!chuan(x.duKienThieu)) L(x.id, ten + "thiếu duKienThieu"); if (!(x.anhEm || []).length) L(x.id, ten + "CAN_DIEU_KIEN cần ≥1 anhEm");
        if (!("dieuKienTuMoTa" in x)) L(x.id, ten + "CAN_DIEU_KIEN thiếu trường dieuKienTuMoTa (chuỗi con moTa hoặc null)");
        else if (x.dieuKienTuMoTa != null && (!chuan(x.dieuKienTuMoTa) || !chuan(m.moTa).toLowerCase().includes(chuan(x.dieuKienTuMoTa).toLowerCase()))) L(x.id, ten + "dieuKienTuMoTa không phải chuỗi con nguyên văn của moTa"); }
      const ids = trongGoi(m); const re = { 4: /^bieu:\d{4}$/, 6: /^bieu:\d{6}$/, 8: /^bieu:\d{8}$/ }[x.bacDung];
      const cha = { 4: "", 6: ma.slice(0, 4), 8: ma.slice(0, 6) }[x.bacDung] ?? "";
      for (const a of x.anhEm || []) {
        if (!ids.has(a)) L(x.id, ten + "anhEm không thuộc gói: " + a);
        else if (!re || !re.test(a) || !a.slice(5).startsWith(cha) || a === "bieu:" + ma.slice(0, x.bacDung)) L(x.id, ten + "anhEm sai cấp với bacDung " + x.bacDung + ": " + a);
      }
    }
  };
  for (const x of dong) {
    if (!mucs.has(x.id)) { L(x.id, "id không có trong đầu vào"); continue; }
    if (thay.has(x.id)) L(x.id, "trùng mục"); thay.add(x.id);
    const m = mucs.get(x.id);
    if (!DONG.test(x.nguoiDoc || "")) L(x.id, "nguoiDoc sai dạng");
    else if (m.chot.kiemCheo && [m.chot.kiemCheo.A, m.chot.kiemCheo.B].map(dongCua).includes(dongCua(x.nguoiDoc))) L(x.id, "nguoiDoc trùng dòng A/B");
    kiemDoc(x, m, "");
    if (vai === "pb" || vai === "chot") {
      const p = x.phanBien; if (!p) { L(x.id, "thiếu phanBien"); continue; }
      if (!DONG.test(p.nguoiPhanBien || "") || dongCua(p.nguoiPhanBien) === dongCua(x.nguoiDoc)) L(x.id, "nguoiPhanBien phải khác dòng người đọc");
      if (!["GIU", "SUA"].includes(p.ketLuan)) L(x.id, "phanBien.ketLuan phải GIU|SUA");
      if (!chuan(p.lyDo)) L(x.id, "phanBien thiếu lyDo");
      if (p.ketLuan === "SUA") { if (!p.sua) L(x.id, "SUA thiếu sua"); else kiemDoc({ id: x.id, ...p.sua }, m, "sua."); }
      if (vai === "chot" && p.ketLuan === "SUA") { const c = x.chotNguoiDoc;
        if (!c || dongCua(c.nguoiChot) !== dongCua(x.nguoiDoc) || typeof c.dongYPhanBien !== "boolean" || !chuan(c.lyDo)) L(x.id, "SUA thiếu chotNguoiDoc hợp lệ (nguoiChot = người đọc, dongYPhanBien, lyDo)"); }
    }
  }
  for (const id of mucs.keys()) if (!thay.has(id)) L(id, "thiếu mục");
  return loi;
}
const doc = (N) => [JSON.parse(fs.readFileSync(path.join(GOC, "dau-vao/phan-" + N + ".json"), "utf8")), JSON.parse(fs.readFileSync(path.join(GOC, "may/cau/phan-" + N + ".json"), "utf8"))];
const jl = (f) => fs.readFileSync(f, "utf8").split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));
function tuThu() {
  const [dv, cau] = doc(1); const m = dv.muc.find((x) => x.id === "t84:0016");
  const nd = "gemini-4-carbon";
  const tot = dv.muc.map((x) => x.id === m.id
    ? { id: m.id, ketLuan: "CAN_DIEU_KIEN", bacDung: 6, duKienThieu: "van có dùng trong truyền động thuỷ lực/khí nén hay không", anhEm: ["bieu:848180"], dieuKienTuMoTa: "truyền động dầu thủy lực", trich: [{ id: "bieu:848120", cau: "Van dùng trong truyền động dầu thủy lực hoặc khí nén" }], lyDo: "thử", nguoiDoc: nd }
    : { id: x.id, ketLuan: "GIU", bacDung: null, chuTrongTen: [x.ten.slice(0, 3)], trich: [{ id: "bieu:" + x.chot.ma, cau: cau["bieu:" + x.chot.ma].slice(0, 5) }], lyDo: "thử", nguoiDoc: nd });
  const sao = () => JSON.parse(JSON.stringify(tot)); const i = tot.findIndex((x) => x.id === m.id);
  const nguoc = [
    ["trích bịa", (d) => { d[i].trich[0].cau = "van điện từ luôn thuộc 8481.80"; }],
    ["anhEm sai cấp", (d) => { d[i].anhEm = ["bieu:84818099"]; }],
    ["thiếu mục", (d) => { d.pop(); }],
    ["nguoiDoc trùng A/B", (d) => { d[i].nguoiDoc = "gemini-4-argon"; }],
    ["CAN_DIEU_KIEN không anhEm", (d) => { d[i].anhEm = []; }],
    ["GIU chữ không có trong tên", (d) => { d[(i + 1) % d.length].chuTrongTen = ["chữ bịa xyz"]; }],
    ["GIU chữ chỉ có trong moTa", (d) => { Object.assign(d[i], { ketLuan: "GIU", bacDung: null, chuTrongTen: ["truyền động dầu thủy lực"] }); }],
    ["dieuKienTuMoTa bịa", (d) => { d[i].dieuKienTuMoTa = "dùng cho khí nén áp cao"; }],
    ["CAN_DIEU_KIEN thiếu dieuKienTuMoTa", (d) => { delete d[i].dieuKienTuMoTa; }],
  ];
  const l0 = kiem(dv, cau, tot); console.log("ca tốt:", l0.length, "lỗi", l0.slice(0, 3));
  let ok = l0.length === 0;
  for (const [ten, f] of nguoc) { const d = sao(); f(d); const l = kiem(dv, cau, d); console.log("ca ngược", ten + ":", l.length ? "ĐỎ" : "LỌT"); if (!l.length) ok = false; }
  console.log(ok ? "TỰ THỬ ĐẠT" : "TỰ THỬ HỎNG"); process.exit(ok ? 0 : 1);
}
const a = process.argv.slice(2);
if (a[0] === "--tu-thu") tuThu();
else if (a[0]) {
  const N = a[0]; const vai = a.includes("--vai") ? a[a.indexOf("--vai") + 1] : "doc";
  const tep = a.includes("--tep") ? a[a.indexOf("--tep") + 1] : path.join(GOC, { doc: "ket-qua", pb: "phan-bien", chot: "chot" }[vai], "phan-" + N + ".jsonl");
  const [dv, cau] = doc(N); const l = kiem(dv, cau, jl(tep), vai);
  const dem = {}; for (const x of jl(tep)) { const k = (x.phanBien?.ketLuan === "SUA" && (vai !== "chot" || x.chotNguoiDoc?.dongYPhanBien) ? x.phanBien.sua.ketLuan : x.ketLuan) + (x.bacDung ? "@" + x.bacDung : ""); dem[k] = (dem[k] || 0) + 1; }
  console.log("phan-" + N, vai + ":", l.length ? l.length + " LỖI" : "ĐẠT", JSON.stringify(dem)); l.slice(0, 30).forEach((s) => console.log("  " + s)); process.exit(l.length ? 1 : 0);
} else console.log("node kiem.mjs <N> [--vai doc|pb|chot] [--tep f] | --tu-thu");
