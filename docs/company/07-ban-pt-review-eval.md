# Ban 07 — PT Duyệt & Evaluation Set (`pt-review-eval`)

- **Phụ trách chính:** `UC-06` (PT duyệt/sửa/từ chối video & nhật ký của học viên được phân công), `UC-07` (PT gắn nhãn ẩn danh tập đánh giá ~20–30 video chất lượng), `UC-08` (Báo cáo độ chính xác theo đa số BR-13 & Precision/Recall 4 lỗi BR-14).
- **Liên kết Tổng công ty:** [INDEX.md](./INDEX.md) · **Phụ thuộc:** [Ban 01](./01-ban-platform-db.md), [Ban 02](./02-ban-auth-rbac.md), [Ban 04](./04-ban-video-biomechanics.md), [Ban 05](./05-ban-ai-agent-workout-log.md) · **SRS:** Mục 5.6, 5.7, 5.8, BR-13, BR-14.

## Thư mục sở hữu
- `backend/src/main/java/com/gymai/modules/pt/`
- `frontend/src/modules/pt/`

## Bảng CSDL & API sở hữu
- **Bảng:** `video_labels` (đọc/cập nhật `video_analyses`, `workout_sessions`, `rep_results`).
- **API:** `GET /api/v1/pt/members`, `GET /api/v1/pt/reviews/pending`, `PUT /api/v1/pt/reviews/videos/{id}`, `PUT /api/v1/pt/reviews/logs/{id}`, `GET /api/v1/pt/eval-videos`, `POST /api/v1/pt/labels`, `PATCH /api/v1/admin/video-analyses/{id}/eval-set`, `GET /api/v1/admin/dashboard`, `GET /api/v1/admin/accuracy-report`.
