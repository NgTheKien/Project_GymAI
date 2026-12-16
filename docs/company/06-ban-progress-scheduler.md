# Ban 06 — Tiến độ 1RM & Cảnh báo Tự động (`progress-alerts`)

- **Phụ trách chính:** `UC-05` (Tính 1RM theo công thức Epley `weight × (1 + reps/30)` từ bản ghi `APPROVED`/`AUTO_APPROVED`, biểu đồ tiến độ Recharts) và `UC-11` (Spring `@Scheduled` chạy `00:00 UTC+7` sinh 3 loại cảnh báo `MISSED_SESSION`, `FAST_LOAD_INCREASE`, `PLATEAU`).
- **Liên kết Tổng công ty:** [INDEX.md](./INDEX.md) · **Phụ thuộc:** [Ban 01](./01-ban-platform-db.md), [Ban 05](./05-ban-ai-agent-workout-log.md) · **SRS:** Mục 5.5, 5.11, BR-10..12.

## Thư mục sở hữu
- `backend/src/main/java/com/gymai/modules/progress/`
- `frontend/src/modules/progress/`

## Bảng CSDL & API sở hữu
- **Bảng:** `progress_alerts` (đọc thêm `workout_sessions`, `workout_sets`).
- **API:** `GET /api/v1/progress/metrics`.
