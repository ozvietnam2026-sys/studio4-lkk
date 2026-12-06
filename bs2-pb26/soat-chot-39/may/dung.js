// Dựng gói soát chốt không điều kiện cho MỘT chương từ ảnh chụp origin/main (thư mục SRC). Không sửa gì trong hs-code-api.
// node may/dung.js <SRC> <thuMucRa> <chuong 2 số> [idCaCai]
// Quy trình (QT 06/12): đọc lần 1 (dòng khác A/B) → ĐỌC MÙ lần 2 (dòng khác người đọc 1 và khác A/B, không thấy bản lần 1)
// → máy so khớp → mục lệch qua trọng tài.
"use strict";
process.env.HS_GOI_BAC_DU = "on";
const fs = require("fs"), path = require("path");
const [SRC, RA] = [path.resolve(process.argv[2]), path.resolve(process.argv[3])];
const CH = process.argv[4]; const CA_CAI = process.argv[5] || null;
if (!/^\d{2}$/.test(CH || "")) { console.error("thiếu chương 2 số"); process.exit(2); }
const { goiBac } = require(SRC + "/lib/tri-thuc/goi-bac");
const { chu } = require(SRC + "/lib/tri-thuc/ghim-toa-do");
const jl = (f) => fs.readFileSync(f, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const bieu = jl(SRC + "/data/luat-goc/bieu.jsonl");
const nguon = {};
for (const f of ["ten-thi-truong-" + CH + ".json", "ten-thi-truong-trong-tai-" + CH + ".json"]) {
  const p = SRC + "/data/thuc-the/nguon/" + f; if (!fs.existsSync(p)) continue;
  const j = JSON.parse(fs.readFileSync(p, "utf8")); for (const x of (Array.isArray(j) ? j : j.muc || [])) nguon[x.id] = x;
}
const dongLuat = (re) => bieu.filter((b) => re.test(b.id)).map((b) => ({ id: b.id, chu: b.nguyenVan }));
const dong = (d) => String(d || "").split("-")[2];
const TAT_CA = ["carbon", "argon", "hydrogen", "neon"];
const muc = [];
for (const d of jl(SRC + "/data/thuc-the/" + CH + ".jsonl")) {
  const c = d.chot;
  if (!["TEN_THI_TRUONG_DONG_THUAN", "TEN_THI_TRUONG_TRONG_TAI"].includes(d.quyTacTen) || !c || c.cap !== 8) continue;
  if (!(d.thuoc || []).every((t) => t.dieuKien == null) || c.giaDinh || d.giaDinh) continue;
  const id = d.nguon.replace(/^thi-truong:/, ""); const n = nguon[id] || {};
  const vc = ((d.vaChamTen || {}).vaChamVoi || []).map((x) => (/^(?:nhom|bieu):(\d{4})/.exec(x) || [])[1]).filter(Boolean);
  const ungVien = [...new Set([c.ma.slice(0, 4), ...vc])].slice(0, 5);
  const ab = [dong(c.kiemCheo && c.kiemCheo.A), dong(c.kiemCheo && c.kiemCheo.B)];
  const ung = TAT_CA.filter((x) => !ab.includes(x));
  // ưu tiên dòng đang có hạn mức: Carbon, Argon. Cặp A/B là neon+hydrogen → Argon đọc 1, Carbon đọc mù 2.
  const [doc1, doc2] = ung.includes("carbon") && ung.includes("argon") ? ["argon", "carbon"] : ung;
  muc.push({ id, ten: d.ten, moTa: n.moTa ?? null, thucThe: d.id, quyTacTen: d.quyTacTen,
    chot: { ma: c.ma, vet: c.vet, kiemCheo: c.kiemCheo }, ungVien4: ungVien, ab, doc1, doc2 });
}
muc.sort((a, b) => a.chot.ma.localeCompare(b.chot.ma) || a.id.localeCompare(b.id));
if (process.argv.includes("--liet-ke")) { for (const m of muc) console.log(JSON.stringify({ id: m.id, ma: m.chot.ma, ab: m.ab.join("+"), ten: m.ten, moTa: m.moTa })); process.exit(0); }
const cai = CA_CAI ? muc.find((m) => m.id === CA_CAI) : null;
if (CA_CAI && !cai) { console.error("không thấy ca cài " + CA_CAI); process.exit(2); }
const cap = {}; for (const m of muc) (cap[m.doc1 + "+" + m.doc2] ||= []).push(m);
const chia = (ds, k) => { const s = Math.ceil(ds.length / Math.ceil(ds.length / k)); const o = []; for (let i = 0; i < ds.length; i += s) o.push(ds.slice(i, i + s)); return o; };
const phan = [];
for (const [k, ds] of Object.entries(cap).sort((a, b) => b[1].length - a[1].length))
  for (const p of chia(ds, 60)) { const [d1, d2] = k.split("+"); phan.push({ nguoiDoc1: "gemini-4-" + d1, nguoiDoc2: "gemini-4-" + d2, ds: p }); }
if (cai) for (const p of phan) if (!p.ds.some((m) => m.id === CA_CAI)) p.ds = [...p.ds, cai];
const ID_RE = /^(?:bieu|chuong|nhom|phan|sen|wco|gir|phan-nhom|tb|thong-bao):[^\s]+$/;
fs.mkdirSync(RA + "/dau-vao", { recursive: true }); fs.mkdirSync(RA + "/may/cau", { recursive: true });
phan.forEach((p, i) => {
  const N = i + 1, goi = {}, cau = {};
  const gom = (o) => { if (Array.isArray(o)) return o.forEach(gom); if (!o || typeof o !== "object") return;
    for (const [k, v] of Object.entries(o)) {
      if (typeof v === "string" && ID_RE.test(v)) { const g = v; for (const x of [g, g.split("#")[0]]) if (!(x in cau)) { const t = chu(x); if (t != null) cau[x] = t; }
        const inl = o.chu ?? o.nguyenVan ?? o.noiDung ?? o.cau; if (k === "id" && typeof inl === "string" && !(g in cau)) cau[g] = inl; }
      else gom(v);
    } };
  const lay = (k, f) => { if (!(k in goi)) { goi[k] = f(); gom(goi[k]); } return k; };
  const ds = p.ds.map((m) => {
    const n4 = m.chot.ma.slice(0, 4), n6 = m.chot.ma.slice(0, 6);
    const o = { id: m.id, ten: m.ten, moTa: m.moTa, chot: m.chot, caCai: m.id === CA_CAI || undefined,
      goi: { bac4: lay("4:" + m.ungVien4.join(","), () => goiBac({ ungVien: m.ungVien4 })),
             bac6: lay("6:" + n4, () => goiBac({ nut: n4 })), bac8: lay("8:" + n6, () => goiBac({ nut: n6 })) },
      dong6: dongLuat(new RegExp("^bieu:" + n4 + "\\d{2}$")), dong8: dongLuat(new RegExp("^bieu:" + n6 + "\\d{1,2}$")) };
    gom(o.chot.vet); gom(o.dong6); gom(o.dong8);
    return o;
  });
  fs.writeFileSync(RA + "/dau-vao/phan-" + N + ".json", JSON.stringify({ chuong: CH, phan: N, nguoiDoc1: p.nguoiDoc1, nguoiDoc2: p.nguoiDoc2,
    soMuc: ds.length, muc: ds, goi }, null, 1));
  fs.writeFileSync(RA + "/may/cau/phan-" + N + ".json", JSON.stringify(cau));
  console.log("phan-" + N, p.nguoiDoc1, "→ mù", p.nguoiDoc2, ds.length, "muc,", Object.keys(goi).length, "goi,", Object.keys(cau).length, "cau,",
    Math.round(fs.statSync(RA + "/dau-vao/phan-" + N + ".json").size / 1024) + "KB");
});
