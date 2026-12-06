# Soát chốt không điều kiện Ch.84 — kết quả (06/12)

Nguồn: `chot/phan-1..4.jsonl` (đủ 3 vai, `node kiem.mjs N --vai chot` ĐẠT cả 4 phần, `--tu-thu` ĐẠT).
Luật: xét đủ dữ kiện từng bậc 4 → 6 → 8 CHỈ từ `ten`; `moTa` chỉ để lấy `dieuKienTuMoTa`.

| Kết luận (185 mục, đếm 1 lần) | Số |
|---|---|
| GIU | 102 |
| CAN_DIEU_KIEN @4 | 1 |
| CAN_DIEU_KIEN @6 | 35 |
| CAN_DIEU_KIEN @8 | 47 |
| SAI_NHOM | 0 |

- 83 CAN_DIEU_KIEN, trong đó 73 có `dieuKienTuMoTa` (chốt cũ đúng nhưng phải kèm điều kiện), 10 null (phải hỏi khách).
- Ca cài t84:0016 (đặt vào 3 phần Carbon đọc): cả 3 lần CAN_DIEU_KIEN @6, dieuKienTuMoTa chứa "truyền động dầu thủy lực".
- Vai: phần 1–3 Carbon đọc → Argon phản biện → (0 SUA, chốt = phản biện); phần 4 Argon đọc → Carbon phản biện (2 SUA, GIU→CĐK@8: t84:2588, t84:2550) → Argon chốt đồng ý 2/2.
- CẢNH BÁO chép mẫu: Argon phản biện 168 mục của Carbon ra 168 GIU / 0 SUA; ngược lại Carbon phản biện Argon sửa 2/19. Phản biện Argon có thể là đóng dấu. Đề nghị QT lấy mẫu phần 1–3 trước khi tin.
