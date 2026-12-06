# Job BỔ SUNG SỔ — vá lỗ hổng luật trong sổ tay nhóm HS (hs-code-api)

Nguồn việc: đợt khoan A1/A2 (ozvietnam/hs-code-api PR #2718) tìm ra 11 nhóm 4 số mà sổ tay thiếu câu luật,
làm hệ thống dừng ở 6 số hoặc chọn sai nhóm. Việc của bạn: **tìm câu luật NGUYÊN VĂN trong gói nguồn** và soạn mục bổ sung.

## Nguyên tắc (bắt buộc)
- Repo này SỐ HOÁ LUẬT. Không đoán mã, không viết luật theo từ khoá. Mỗi mục phải dựa trên một câu luật có thật.
- `trich` = chép NGUYÊN VĂN một đoạn trong `dau-vao/<nhom>.json` → `nguon["<mã nguồn>"]`, và `nguon` = đúng mã nguồn đó. Không sửa chữ, không tóm tắt.
- Chỉ trích từ gói của chính nhóm đó. `docThem` chỉ để hiểu nhóm đối chiếu, KHÔNG được trích.
- Không có câu luật cho lỗ hổng → ghi vào `khongTimThay` (lỗ hổng gì, đã tìm ở mã nguồn nào). Đừng bịa.
- Không lặp mục đã có (`daCo`).
- Ghi tệp bằng công cụ tạo/sửa tệp của Studio (không dùng shell/node fs). Mỗi lượt tối đa 4 nhóm, xong lượt thì đẩy GitHub.

## Đầu vào: `dau-vao/<nhom>.json`
`nhom`, `loHong` (mô tả lỗ hổng + ca khách làm lộ), `nguon` (văn bản nguyên văn được phép trích), `dong8` (dòng 8 số của nhóm), `daCo` (mục sổ tay hiện có), `docThem` (nguồn nhóm đối chiếu, chỉ đọc).

## Đầu ra: `ket-qua/<nhom>.json`
```json
{
  "nhom": "0208",
  "moHinh": "gemini-4-<dòng>",
  "loaiTru":  [{"dieuKien": "...", "sangNhom": "0210", "nguon": "<mã>", "trich": "<nguyên văn>"}],
  "phanBiet": [{"hoi": "...?", "neuCo": "0210", "neuKhong": "0208", "nguon": "<mã>", "trich": "<nguyên văn>"}],
  "tieuChi6": [{"hs6": "020890", "fact": "tenFactCamelCase", "op": "=", "value": true, "donVi": null, "nguon": "<mã>", "trich": "<nguyên văn>"}],
  "khongTimThay": [{"loHong": "...", "daTimO": "mã nguồn đã đọc"}]
}
```
- `phanBiet`: một vế `neuCo`/`neuKhong` phải là chính nhóm này; `hoi` là câu hỏi có/không về bản chất hàng.
- `tieuChi6`: `hs6` phải là phân nhóm 6 số có trong `dong8`; `op` ∈ `= != < <= > >= in`.

## Cổng
`node kiem.mjs <nhom>` = 0 lỗi mới được đẩy. `node kiem.mjs --tu-thu` kiểm chính cổng (ca ngược phải đỏ).

## Phân vai
Soạn: một dòng Gemini 4. Phản biện: **dòng khác** người soạn, ghi `phanBien` vào cùng tệp: mỗi mục `GIU` / `SUA` (kèm lý do + trích đúng) / `BO`. Chốt: người soạn đồng ý hoặc bác từng SUA. QT soát mẫu rồi nạp vào hs-code-api bằng `scripts/check-so-tay.mjs --raw`.

## Ví dụ làm tay
`vi-du/0208.json` (QT làm tay, cổng ĐẠT) — chỉ là mẫu khuôn. Nhóm 0208 vẫn phải làm đủ: loại trừ sang 02.10 VÀ 02.07, kèm phanBiet nếu có câu luật.
