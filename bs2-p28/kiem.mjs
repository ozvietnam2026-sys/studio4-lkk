// kiem.mjs — cổng máy job BỔ SUNG SỔ. Dùng: node kiem.mjs [nhom…] | node kiem.mjs --tu-thu
// Kiểm ket-qua/<nhom>.json: khuôn, trích NGUYÊN VĂN có trong dau-vao/<nhom>.json (nguon[mã]),
// hs6 thuộc nhóm, sangNhom/neuCo/neuKhong là mã 4 số, không trùng mục đã có (daCo).
import fs from 'node:fs';
const norm = (s) => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim();
const is4 = (x) => /^\d{4}$/.test(String(x || ''));
export function kiemMot(goi, kq) {
  const loi = [];
  if (!kq || kq.nhom !== goi.nhom) loi.push('nhom-khong-khop');
  const nguon = goi.nguon || {};
  const hs6Hop = new Set((goi.dong8 || []).map((d) => String(d.hs || d.ma || d).replace(/\D/g, '').slice(0, 6)));
  const daCo = new Set(['loaiTru', 'phanBiet', 'tieuChi6'].flatMap((k) => (goi.daCo?.[k] || []).map((x) => k + '|' + norm(x.trich))));
  const tr = (k, i, x) => {
    if (!x.nguon || !(x.nguon in nguon)) return loi.push(`${k}[${i}] nguon-khong-co-trong-goi:${x.nguon}`);
    if (!norm(x.trich) || norm(x.trich).length < 12) return loi.push(`${k}[${i}] trich-qua-ngan`);
    if (!norm(nguon[x.nguon]).includes(norm(x.trich))) loi.push(`${k}[${i}] trich-khong-nguyen-van`);
    if (daCo.has(k + '|' + norm(x.trich))) loi.push(`${k}[${i}] trung-muc-da-co`);
    if (x.nguonLoai && !['AI_DA_KIEM'].includes(x.nguonLoai)) loi.push(`${k}[${i}] nguonLoai-chi-duoc-AI_DA_KIEM`);
  };
  (kq.loaiTru || []).forEach((x, i) => { tr('loaiTru', i, x); if (!norm(x.dieuKien)) loi.push(`loaiTru[${i}] thieu-dieuKien`); if (!is4(x.sangNhom) || x.sangNhom === goi.nhom) loi.push(`loaiTru[${i}] sangNhom-sai`); });
  (kq.phanBiet || []).forEach((x, i) => { tr('phanBiet', i, x); if (!norm(x.hoi).endsWith('?')) loi.push(`phanBiet[${i}] hoi-phai-la-cau-hoi`); if (!is4(x.neuCo) || !is4(x.neuKhong) || x.neuCo === x.neuKhong) loi.push(`phanBiet[${i}] neuCo/neuKhong-sai`); if (![x.neuCo, x.neuKhong].includes(goi.nhom)) loi.push(`phanBiet[${i}] mot-ve-phai-la-nhom-nay`); });
  (kq.tieuChi6 || []).forEach((x, i) => { tr('tieuChi6', i, x); if (!/^\d{6}$/.test(x.hs6 || '') || !x.hs6.startsWith(goi.nhom)) loi.push(`tieuChi6[${i}] hs6-sai`); else if (hs6Hop.size && !hs6Hop.has(x.hs6)) loi.push(`tieuChi6[${i}] hs6-khong-co-trong-bieu`); if (!/^[a-z][A-Za-z0-9_]*$/.test(x.fact || '')) loi.push(`tieuChi6[${i}] fact-sai-khuon`); if (!['=', '!=', '<', '<=', '>', '>=', 'in'].includes(x.op)) loi.push(`tieuChi6[${i}] op-sai`); });
  (kq.khongTimThay || []).forEach((x, i) => { if (!norm(x.loHong) || !norm(x.daTimO)) loi.push(`khongTimThay[${i}] thieu-truong`); });
  const n = ['loaiTru', 'phanBiet', 'tieuChi6'].reduce((s, k) => s + (kq[k]?.length || 0), 0);
  if (n === 0 && !(kq.khongTimThay || []).length) loi.push('rong: phai co muc moi hoac khongTimThay');
  if (!norm(kq.moHinh)) loi.push('thieu-moHinh');
  return loi;
}
const doc = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
if (process.argv.includes('--tu-thu')) {
  const goi = { nhom: '0000', nguon: { 'x.nhom': 'Câu luật mẫu dùng để thử cổng máy kiểm nguyên văn.' }, dong8: [{ ma: '00001000' }], daCo: {} };
  const tot = { nhom: '0000', moHinh: 'thu', loaiTru: [{ dieuKien: 'thử', sangNhom: '1111', nguon: 'x.nhom', trich: 'Câu luật mẫu dùng để thử' }] };
  const xau = { nhom: '0000', moHinh: 'thu', loaiTru: [{ dieuKien: 'thử', sangNhom: '1111', nguon: 'x.nhom', trich: 'Câu luật bị sửa chữ dùng để thử' }], tieuChi6: [{ hs6: '999999', fact: 'X', op: '~', nguon: 'y', trich: 'abc' }] };
  const a = kiemMot(goi, tot), b = kiemMot(goi, xau);
  console.log('ca tốt:', a.length, 'lỗi; ca ngược:', b.length, 'lỗi');
  process.exit(a.length === 0 && b.length >= 4 ? 0 : 1);
}
const ds = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync('ket-qua').filter((f) => f.endsWith('.json')).map((f) => f.slice(0, 4));
let tong = 0;
for (const n of ds) {
  if (!fs.existsSync(`ket-qua/${n}.json`)) { console.log(`${n}: chưa có ket-qua/${n}.json`); tong++; continue; }
  let loi; try { loi = kiemMot(doc(`dau-vao/${n}.json`), doc(`ket-qua/${n}.json`)); } catch (e) { loi = ['json-hong: ' + e.message]; }
  const kq = loi.length ? null : doc(`ket-qua/${n}.json`);
  console.log(`${n}: ${loi.length ? loi.length + ' lỗi' : `ĐẠT (loaiTru ${kq.loaiTru?.length || 0}, phanBiet ${kq.phanBiet?.length || 0}, tieuChi6 ${kq.tieuChi6?.length || 0}, khongTimThay ${kq.khongTimThay?.length || 0})`}`);
  loi.forEach((l) => console.log('  ✗ ' + l)); tong += loi.length;
}
process.exit(tong ? 1 : 0);
