// Bổ sung bảng câu may/cau/phan-N.json cho cổng kiem: id lồng trong chuỗi (vd "[mô tả: nhom:8504:ct:12#1]")
// và câu #k của mỗi đoạn có mặt trong gói khi chữ câu đó xuất hiện nguyên văn trong gói. Không đổi dau-vao.
// node may/bo-sung-cau.js <SRC> <thuMucSoatChot>   (chạy với cwd = SRC)
"use strict";
process.env.HS_GOI_BAC_DU = "on";
const fs = require("fs"), path = require("path");
const [SRC, D] = [path.resolve(process.argv[2]), path.resolve(process.argv[3])];
const { chu } = require(SRC + "/lib/tri-thuc/ghim-toa-do");
const RE = /(?:bieu|chuong|nhom|phan|sen|wco|gir|phan-nhom|tb|thong-bao):[A-Za-z0-9:._#-]+/g;
for (const f of fs.readdirSync(D + "/dau-vao").filter((x) => /^phan-\d+\.json$/.test(x))) {
  const raw = fs.readFileSync(D + "/dau-vao/" + f, "utf8"); const goi = JSON.parse(raw);
  const chuoi = []; (function g(o) { if (typeof o === "string") chuoi.push(o); else if (o && typeof o === "object") Object.values(o).forEach(g); })(goi);
  const toan = chuoi.join("\n");
  const pc = D + "/may/cau/" + f; const cau = JSON.parse(fs.readFileSync(pc, "utf8")); const truoc = Object.keys(cau).length;
  const gan = (x) => { if (x in cau) return; const t = chu(x); if (t != null) cau[x] = t; };
  const ids = new Set((toan.match(RE) || []).map((x) => x.replace(/[.:,;]+$/, "")));
  for (const x of ids) { gan(x); gan(x.split("#")[0]); }
  for (const b of new Set([...Object.keys(cau)].map((x) => x.split("#")[0])))
    for (let k = 1; k <= 60; k++) { const x = b + "#" + k; if (x in cau) continue; const t = chu(x); if (t == null) break;
      const dau = String(t).trim().slice(0, 60); if (dau && toan.includes(dau.replace(/…$/, ""))) cau[x] = t; }
  fs.writeFileSync(pc, JSON.stringify(cau));
  console.log(f, truoc, "→", Object.keys(cau).length, "cau");
}
