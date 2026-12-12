# Ban 04 — Phân tích Video Kỹ thuật (`video-biomechanics`)

- **Phụ trách chính:** `UC-03` — Trích xuất keypoints video trên trình duyệt (MediaPipe Pose) cho 3 bài cố định (`SQUAT`, `BENCH_PRESS`, `DEADLIFT`), Server Rule Engine đếm rep, đo tốc độ, bắt 4 lỗi chuẩn (`SHALLOW_DEPTH`, `KNEE_VALGUS`, `BACK_ROUNDING`, `ASYMMETRY`), gọi Ban 05 diễn đạt góp ý, tự gán `PENDING_REVIEW` hoặc `AUTO_APPROVED`.
- **Liên kết Tổng công ty:** [INDEX.md](./INDEX.md) · **Phụ thuộc:** [Ban 01](./01-ban-platform-db.md), [Ban 02](./02-ban-auth-rbac.md), [Ban 05](./05-ban-ai-agent-workout-log.md) · **SRS:** Mục 5.3, BR-01..06.

## Thư mục sở hữu
- `backend/src/main/java/com/gymai/modules/video/`
- `frontend/src/modules/video/`

## Bảng CSDL & API sở hữu
- **Bảng:** `video_analyses`, `rep_results`.
- **API:** `POST /api/v1/video/analyze`, `GET /api/v1/video/analyses`.
