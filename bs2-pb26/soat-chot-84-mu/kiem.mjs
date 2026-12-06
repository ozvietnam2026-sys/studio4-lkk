// Cổng máy soát chốt không điều kiện (quy trình đọc mù, QT 06/12).
//   node kiem.mjs <N> [--vai doc1|doc2|tt] [--tep f]   kiểm một tệp
//   node kiem.mjs <N> --so      máy so bản đọc 1 (ket-qua/) với bản đọc mù 2 (doc-mu-2/) → so-khop/phan-N.json
//   node kiem.mjs <N> --chot    sau trọng tài: ghép chot/phan-N.jsonl (khớp → bản 1; lệch → trọng tài) + đếm
//   node kiem.mjs --tu-thu      ca tốt + ca ngược (đáp án ca cài ở may/ca-cai.json, không nằm trong AGENTS.md)
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const GOC = path.dirname(fileURLToPath(import.meta.url));
const chuan = (s) => String(s ?? "").normalize("NFC").replace(/\s+/g, " ").trim();
const DONG = /^gemini-4-(argon|neon|hydrogen|carbon)$/;
const dongCua = (m) => String(m).split("-")[2];
const abCua = (m) => (m.chot.kiemCheo ? [m.chot.kiemCheo.A, m.chot.kiemCheo.B].map(dongCua) : []);
const THU_MUC = { doc1: "ket-qua", doc2: "doc-mu-2", tt: "trong-tai", chot: "chot" };
export function kiem(dauVao, cau, dong, vai = "doc1", phu = {}) {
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
      // gói có chỗ cắt câu bằng "…": chấp nhận trích cắt đuôi "…" nếu phần trước (≥ 20 ký tự) là nguyên văn
      const q = chuan(t.cau), qc = q.replace(/\s*(?:…|\.\.\.)$/, "");
      if (!q || !(chuan(g).includes(q) || (qc !== q && qc.length >= 20 && chuan(g).includes(qc)))) L(x.id, ten + "trich không phải nguyên văn của " + t.id);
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
  const canDu = vai === "tt" ? new Set(phu.lech || []) : new Set(mucs.keys());
  for (const x of dong) {
    if (!mucs.has(x.id)) { L(x.id, "id không có trong đầu vào"); continue; }
    if (vai === "tt" && !canDu.has(x.id)) { L(x.id, "trọng tài cho mục không lệch"); continue; }
    if (thay.has(x.id)) L(x.id, "trùng mục"); thay.add(x.id);
    const m = mucs.get(x.id); const ab = m.caCai ? [] : abCua(m);
    if (vai === "tt") {
      const t = x.nguoiTrongTai;
      if (!DONG.test(t || "")) L(x.id, "nguoiTrongTai sai dạng");
      else if (ab.includes(dongCua(t)) || dongCua(t) === dongCua(dauVao.nguoiDoc2)) L(x.id, "nguoiTrongTai phải khác A/B và khác người đọc mù 2 (dòng thứ ba, không có thì người đọc 1)");
      if (![1, 2, 0].includes(x.chonBan)) L(x.id, "chonBan phải 1 | 2 | 0 (0 = kết luận khác cả hai)");
    } else {
      const muon = vai === "doc2" ? dauVao.nguoiDoc2 : dauVao.nguoiDoc1;
      if (!DONG.test(x.nguoiDoc || "")) L(x.id, "nguoiDoc sai dạng");
      else if (ab.includes(dongCua(x.nguoiDoc))) L(x.id, "nguoiDoc trùng dòng A/B");
      else if (dongCua(x.nguoiDoc) !== dongCua(muon)) L(x.id, "nguoiDoc phải là " + muon + " (vai " + vai + ")");
      if (x.phanBien || x.banDoc1) L(x.id, "bản đọc không được chứa kết quả/phản biện của người khác");
    }
    kiemDoc(x, m, "");
  }
  for (const id of canDu) if (!thay.has(id)) L(id, "thiếu mục");
  return loi;
}
const doc = (N) => [JSON.parse(fs.readFileSync(path.join(GOC, "dau-vao/phan-" + N + ".json"), "utf8")), JSON.parse(fs.readFileSync(path.join(GOC, "may/cau/phan-" + N + ".json"), "utf8"))];
const jl = (f) => fs.readFileSync(f, "utf8").split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));
const tep = (vai, N) => path.join(GOC, THU_MUC[vai], "phan-" + N + ".jsonl");
const khoa = (x) => x.ketLuan + (x.ketLuan === "GIU" ? "" : "@" + x.bacDung);
export function so(b1, b2) {
  const m2 = new Map(b2.map((x) => [x.id, x])); const khop = [], lech = [];
  for (const x of b1) { const y = m2.get(x.id); if (!y) continue;
    if (khoa(x) === khoa(y)) khop.push(x.id);
    else lech.push({ id: x.id, ban1: khoa(x), ban2: khoa(y), kieu: x.ketLuan !== y.ketLuan ? [x.ketLuan, y.ketLuan].sort().join("↔") : "lệch bậc " + [x.bacDung, y.bacDung].sort().join("/") }); }
  const kieu = {}; for (const l of lech) kieu[l.kieu] = (kieu[l.kieu] || 0) + 1;
  return { khop: khop.length, lech: lech.length, kieu, dsLech: lech };
}
const dem = (ds) => { const d = {}; for (const x of ds) d[khoa(x)] = (d[khoa(x)] || 0) + 1; return d; };
function tuThu() {
  const cc = JSON.parse(fs.readFileSync(path.join(GOC, "may/ca-cai.json"), "utf8"));
  const [dv, cau] = doc(cc.phan); const m = dv.muc.find((x) => x.id === cc.id);
  const lam = (nd) => dv.muc.map((x) => x.id === m.id ? { ...cc.dung, id: m.id, nguoiDoc: nd }
    : { id: x.id, ketLuan: "GIU", bacDung: null, chuTrongTen: [x.ten.slice(0, 3)], trich: [{ id: "bieu:" + x.chot.ma, cau: cau["bieu:" + x.chot.ma].slice(0, 5) }], lyDo: "thử", nguoiDoc: nd });
  const tot = lam(dv.nguoiDoc1); const i = tot.findIndex((x) => x.id === m.id);
  const sao = () => JSON.parse(JSON.stringify(tot));
  const ab = abCua(dv.muc.find((x) => !x.caCai));
  // ca cài GIU: các ca ngược riêng của CAN_DIEU_KIEN dựng trên một bản CĐK hợp lệ từ chính gói
  const moTaRieng = cc.dung.dieuKienTuMoTa ?? (m.moTa || "").split(/[;:,]/).map((x) => x.trim()).find((x) => x && !chuan(m.ten).includes(chuan(x)));
  const cdk = (d) => { if (cc.dung.ketLuan !== "CAN_DIEU_KIEN") Object.assign(d[i], { ketLuan: "CAN_DIEU_KIEN", bacDung: 6, duKienThieu: "thử",
    anhEm: [m.dong6.map((x) => x.id).find((x) => x !== "bieu:" + m.chot.ma.slice(0, 6))], dieuKienTuMoTa: moTaRieng }); return d; };
  const nguoc = [
    ["trích bịa", (d) => { d[i].trich[0].cau = "câu bịa không có trong luật"; }],
    ["anhEm sai cấp", (d) => { cdk(d); d[i].anhEm = ["bieu:" + m.chot.ma.slice(0, 4)]; }],
    ["thiếu mục", (d) => { d.pop(); }],
    ["nguoiDoc trùng A/B", (d) => { d[(i + 1) % d.length].nguoiDoc = "gemini-4-" + ab[0]; }],
    ["nguoiDoc sai vai (người đọc 2 ghi vào bản 1)", (d) => { d[(i + 1) % d.length].nguoiDoc = dv.nguoiDoc2; }],
    ["CAN_DIEU_KIEN không anhEm", (d) => { cdk(d); d[i].anhEm = []; }],
    ["GIU chữ không có trong tên", (d) => { d[(i + 1) % d.length].chuTrongTen = ["chữ bịa xyz"]; }],
    ["GIU chữ chỉ có trong moTa", (d) => { Object.assign(d[i], { ketLuan: "GIU", bacDung: null, chuTrongTen: [moTaRieng] }); }],
    ["dieuKienTuMoTa bịa", (d) => { cdk(d); d[i].dieuKienTuMoTa = "chuỗi bịa không có trong mô tả"; }],
    ["CAN_DIEU_KIEN thiếu dieuKienTuMoTa", (d) => { cdk(d); delete d[i].dieuKienTuMoTa; }],
    ["bản đọc mang kết quả người khác", (d) => { d[i].banDoc1 = { ketLuan: "GIU" }; }],
  ];
  const l0 = kiem(dv, cau, tot); console.log("ca tốt đọc 1:", l0.length, "lỗi", l0.slice(0, 3));
  let ok = l0.length === 0;
  for (const [ten, f] of nguoc) { const d = sao(); f(d); const l = kiem(dv, cau, d); console.log("ca ngược", ten + ":", l.length ? "ĐỎ" : "LỌT"); if (!l.length) ok = false; }
  // đọc 2 + so + trọng tài
  const b2 = lam(dv.nguoiDoc2); const j = (i + 1) % b2.length; b2[j] = { ...cc.dung, id: b2[j].id, nguoiDoc: dv.nguoiDoc2,
    anhEm: undefined }; delete b2[j].anhEm; b2[j].ketLuan = "SAI_NHOM"; b2[j].bacDung = 4; delete b2[j].dieuKienTuMoTa;
  const l2 = kiem(dv, cau, b2, "doc2"); const s = so(tot, b2);
  console.log("ca tốt đọc 2:", l2.length, "lỗi; so:", s.khop, "khớp,", s.lech, "lệch", JSON.stringify(s.kieu)); if (l2.length || s.lech !== 1) ok = false;
  const ttTot = [{ ...tot[j], nguoiTrongTai: dv.nguoiDoc1, chonBan: 1, lyDo: "thử trọng tài" }]; delete ttTot[0].nguoiDoc;
  const lt = kiem(dv, cau, ttTot, "tt", { lech: s.dsLech.map((x) => x.id) }); console.log("ca tốt trọng tài:", lt.length, "lỗi", lt.slice(0, 2)); if (lt.length) ok = false;
  for (const [ten, f] of [["trọng tài trùng người đọc mù 2", (t) => { t[0].nguoiTrongTai = dv.nguoiDoc2; }], ["trọng tài thiếu mục lệch", (t) => { t.pop(); }],
    ["trọng tài thiếu chonBan", (t) => { delete t[0].chonBan; }]]) {
    const t = JSON.parse(JSON.stringify(ttTot)); f(t); const l = kiem(dv, cau, t, "tt", { lech: s.dsLech.map((x) => x.id) }); console.log("ca ngược", ten + ":", l.length ? "ĐỎ" : "LỌT"); if (!l.length) ok = false; }
  console.log(ok ? "TỰ THỬ ĐẠT" : "TỰ THỬ HỎNG"); process.exit(ok ? 0 : 1);
}
const a = process.argv.slice(2);
if (a[0] === "--tu-thu") tuThu();
else if (a[0] && a.includes("--so")) {
  const N = a[0]; const s = so(jl(tep("doc1", N)), jl(tep("doc2", N)));
  fs.mkdirSync(path.join(GOC, "so-khop"), { recursive: true }); fs.writeFileSync(path.join(GOC, "so-khop/phan-" + N + ".json"), JSON.stringify(s, null, 1));
  console.log("phan-" + N, "so:", s.khop, "khớp,", s.lech, "lệch", JSON.stringify(s.kieu));
} else if (a[0] && a.includes("--chot")) {
  const N = a[0]; const [dv, cau] = doc(N); const b1 = jl(tep("doc1", N)); const s = JSON.parse(fs.readFileSync(path.join(GOC, "so-khop/phan-" + N + ".json"), "utf8"));
  const tt = s.lech ? jl(tep("tt", N)) : []; const l = kiem(dv, cau, tt, "tt", { lech: s.dsLech.map((x) => x.id) });
  if (l.length) { console.log("phan-" + N, "trọng tài:", l.length, "LỖI"); l.slice(0, 30).forEach((x) => console.log("  " + x)); process.exit(1); }
  const mt = new Map(tt.map((x) => [x.id, x])); const ra = b1.map((x) => mt.has(x.id) ? { ...mt.get(x.id), nguon: "trong-tai" } : { ...x, nguon: "khop" });
  fs.mkdirSync(path.join(GOC, "chot"), { recursive: true }); fs.writeFileSync(tep("chot", N), ra.map((x) => JSON.stringify(x)).join("\n") + "\n");
  console.log("phan-" + N, "chot: ĐẠT", s.khop, "khớp,", s.lech, "lệch →", JSON.stringify(dem(ra)));
} else if (a[0]) {
  const N = a[0]; const vai = a.includes("--vai") ? a[a.indexOf("--vai") + 1] : "doc1";
  const f = a.includes("--tep") ? a[a.indexOf("--tep") + 1] : tep(vai, N);
  const [dv, cau] = doc(N); let phu = {};
  if (vai === "tt") phu = { lech: JSON.parse(fs.readFileSync(path.join(GOC, "so-khop/phan-" + N + ".json"), "utf8")).dsLech.map((x) => x.id) };
  const ds = jl(f); const l = kiem(dv, cau, ds, vai, phu);
  console.log("phan-" + N, vai + ":", l.length ? l.length + " LỖI" : "ĐẠT", JSON.stringify(dem(ds))); l.slice(0, 30).forEach((s) => console.log("  " + s)); process.exit(l.length ? 1 : 0);
} else console.log("node kiem.mjs <N> [--vai doc1|doc2|tt] [--tep f] | <N> --so | <N> --chot | --tu-thu");
