# Soát chốt không điều kiện — Chương 84 — ĐỌC MÙ BÙ cho 93 mục GIU của phần 1–3 (bản đọc 1 là Carbon)

Đây là việc SOÁT DỮ LIỆU LUẬT theo ADR-0004 (bản chất hàng → Quy tắc 1 chọn nhóm 4 số → Quy tắc 6 xuống 6 rồi 8 số, chỉ so cùng cấp; bậc nào thiếu dữ kiện thì DỪNG HỎI ở bậc đó) và ADR-0005 (repo số hoá luật cho LLM đọc, không đoán thay).

Mỗi mục là một tên thị trường đang được CHỐT THẲNG mã 8 số mà không kèm điều kiện. Câu hỏi duy nhất:
**CHỈ từ `ten` (không suy thêm), ở từng bậc 4 → 6 → 8, dữ kiện mà dòng được chọn đòi hỏi so với các dòng anh em cùng cấp đã có đủ chưa?**
Vì sao chỉ `ten`: khi thành thực thể, máy khớp câu khách với `ten`; `moTa` không được đọc. Dữ kiện nằm trong `moTa` mà không có trong `ten` sẽ rơi mất, và khách hỏi cùng tên nhưng hàng khác vẫn nhận mã hẹp. Đó chính là lỗi cần bắt.
- Đủ ở cả ba bậc NHỜ CHỮ TRONG `ten` → `GIU`, kèm `chuTrongTen` (chữ nguyên văn trong `ten`, KHÔNG lấy từ `moTa`) và `trich`.
- Bậc đầu tiên `ten` thiếu dữ kiện → `CAN_DIEU_KIEN`, `bacDung` = bậc đó, `duKienThieu` = đúng dữ kiện còn thiếu, `anhEm` = các dòng cùng cấp còn khả dĩ, `dieuKienTuMoTa` = cụm chữ NGUYÊN VĂN trong `moTa` nói đúng dữ kiện đó (có thì chốt cũ vẫn đúng nhưng phải kèm điều kiện này), không có thì `null` (phải hỏi khách).
- `moTa` chỉ dùng để tìm `dieuKienTuMoTa`, không dùng để xét đủ dữ kiện. `ten` trống hoặc chỉ là mã model thì xét đúng như trên (thường dừng ở bậc sớm), không ngoại lệ.
- Chữ luật cho thấy dòng đã chọn sai hẳn (không chỉ thiếu dữ kiện) → `SAI_NHOM`, `bacDung` = bậc sai.

CẤM: đoán theo thói quen thị trường ("thường là…"), tra web, dùng hiểu biết ngoài gói. Không có câu luật để dựa thì ghi lý do và để `CAN_DIEU_KIEN`. "Loại khác" chỉ đúng khi hàng KHÔNG thoả điều kiện các dòng anh em — mô tả không nói thì là thiếu dữ kiện.

## Quy trình (đổi từ Ch.85)
1. ĐỌC LẦN 1: dòng `nguoiDoc1` của phần, ghi `ket-qua/phan-N.jsonl`.
2. ĐỌC MÙ LẦN 2: dòng `nguoiDoc2` (khác người đọc 1, khác A/B), đọc ĐÚNG gói đầu vào, KHÔNG được thấy bản lần 1. Chỉ tải `dau-vao/` và `AGENTS.md`; không mở `ket-qua/`, `so-khop/`, `trong-tai/`, `chot/`. Ghi `doc-mu-2/phan-N.jsonl`, cùng khuôn với lần 1.
3. Máy so: cùng `ketLuan` và cùng `bacDung` → khớp, xong. Lệch → `so-khop/phan-N.json` (`dsLech`: id, ban1, ban2, kieu).
4. TRỌNG TÀI cho mục lệch: dòng thứ ba (khác A/B và khác người đọc mù 2), không có thì người đọc 1. Đọc cả hai lý do, chốt, ghi `trong-tai/phan-N.jsonl` CHỈ các mục lệch: khuôn như bản đọc, thay `nguoiDoc` bằng `nguoiTrongTai`, thêm `chonBan` 1 | 2 | 0 (0 = khác cả hai). Còn nghi thì để `CAN_DIEU_KIEN` (chiều an toàn).

## Đầu vào `dau-vao/phan-N.json`
- `nguoiDoc1`, `nguoiDoc2`: dòng mô hình được giao (luôn khác cả hai dòng A/B đã chốt mục).
- `muc[]`: `id`, `ten`, `moTa`, `chot` {`ma`, `vet` (vết chọn cũ), `kiemCheo` {A, B}}, `goi` {bac4, bac6, bac8 → khoá trong `goi`}, `dong6` (mọi phân nhóm 6 số của nhóm), `dong8` (mọi dòng dưới phân nhóm 6 số đã chọn).
- `goi{}`: gói luật dựng bằng `goi_bac` của hs-code-api (origin/main 7d6d8749f, gói đủ bậc 4). Mỗi câu có `id`; trích phải lấy nguyên văn từ câu có id đó.
- KHÔNG cần đọc `may/` (dữ liệu cho cổng máy).

## Đầu ra — mỗi mục một dòng JSON
- Người đọc 1 → `ket-qua/phan-N.jsonl`, người đọc mù 2 → `doc-mu-2/phan-N.jsonl`: `{"id","ketLuan":"GIU"|"CAN_DIEU_KIEN"|"SAI_NHOM","bacDung":4|6|8|null,"duKienThieu","anhEm":["bieu:…"],"dieuKienTuMoTa":"…"|null,"trich":[{"id","cau"}],"chuTrongTen":["…"],"lyDo","nguoiDoc":"gemini-4-<dòng>"}`
- Trọng tài → `trong-tai/phan-N.jsonl` (chỉ mục lệch): như trên, `nguoiTrongTai` thay `nguoiDoc`, thêm `chonBan`.
- Ghi tệp bằng công cụ tạo/sửa tệp của Studio, KHÔNG shell/node fs. Mỗi lượt ≤ 60 mục, xong là đẩy GitHub. Cuối ghi HẾT HÀNG CHỜ kèm số GIU / CAN_DIEU_KIEN theo bậc / SAI_NHOM.

Cổng máy (chạy ở máy chủ): `node kiem.mjs N [--vai doc1|doc2|tt]`, `node kiem.mjs N --so`, `node kiem.mjs N --chot`, `node kiem.mjs --tu-thu`. Đòi: đủ mục, không trùng; trich là chuỗi con nguyên văn của câu có id đó trong gói; anhEm thuộc gói và đúng cấp/cùng cha với bacDung; CAN_DIEU_KIEN có bacDung + duKienThieu + ≥1 anhEm + dieuKienTuMoTa (chuỗi con moTa hoặc null); GIU có chuTrongTen nằm trong `ten`; nguoiDoc đúng dòng của vai và khác A/B; bản đọc không mang kết quả người khác; trọng tài khác người đọc mù 2, có chonBan, đủ mục lệch.
