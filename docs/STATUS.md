# Trạng thái triển khai dự án GymAI (Cập nhật: 22/12/2026)

## 1. Tổng quan tiến độ theo SRS v2.1
Toàn bộ các Use Case cốt lõi từ **UC-01 đến UC-11** cùng **Kho kiến thức V2 (58 bài tập / 9 nhóm chuyển động)** đã được hiện thực hóa và kiểm thử tự động (Backend JUnit/H2 + Frontend Vitest).

| Mã UC | Tên chức năng | Trạng thái | Thành phần chính |
| :--- | :--- | :--- | :--- |
| **UC-01** | Đăng ký, Đăng nhập & Hồ sơ cơ thể | Hoàn thành | JWT HS256 (24h), BCrypt cost 10, BR-07, BR-11, `/member/profile` |
| **UC-02** | Đánh giá tư thế ảnh tĩnh (FRONT/SIDE) | Hoàn thành | MediaPipe Pose trên trình duyệt, `PostureRuleEngine`, `PiiMaskingService`, `/member/posture` |
| **UC-03** | Phân tích video kỹ thuật & đếm rep | Hoàn thành | `VideoRuleEngine` (3 bài gốc) + `KbVideoRuleEngine` (58 bài KB), `SkeletonReplay`, `/member/video` |
| **UC-04** | Ghi nhật ký tập luyện tiếng Việt & 1RM | Hoàn thành | `POST /api/v1/workouts/parse` (retry tối đa 2 lần, fast-fail 429/503 sang `PARSE_FAILED`), CRUD, 1RM Epley, `/app/logs` |
| **UC-05** | Biểu đồ tiến độ 1RM & Cảnh báo tập luyện | Hoàn thành | `GET /api/v1/progress/1rm`, `GET /api/v1/alerts`, `/app/progress`, `/app/alerts` |
| **UC-06** | Luồng Huấn luyện viên (PT) duyệt bài | Hoàn thành | `GET /api/v1/pt/members`, `GET /api/v1/pt/reviews`, `PATCH /api/v1/pt/reviews/{id}`, `/pt/dashboard`, `/pt/reviews` |
| **UC-07** | Gắn nhãn ẩn danh (Blind Labeling) | Hoàn thành | `GET /api/v1/eval/tasks`, `POST /api/v1/eval/labels` (ẩn tên, chỉ số cơ thể và kết quả AI), `/pt/labels` |
| **UC-08** | Báo cáo độ chính xác AI (Precision / Recall) | Hoàn thành | Đa số nhãn chuẩn (BR-13), Precision/Recall/F1 theo từng lỗi (BR-14), `/admin/dashboard` |
| **UC-09** | Quản lý tài khoản & Khóa/Mở khóa | Hoàn thành | `GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/{id}/status`, `audit_logs`, `/admin/users` |
| **UC-10** | Phân công PT phụ trách hội viên | Hoàn thành | `POST /api/v1/admin/assignments`, `audit_logs`, `/admin/assignments` |
| **UC-11** | Tác vụ chạy ngầm quét cảnh báo 00:00 (UTC+7) | Hoàn thành | `@EnableScheduling` + `ProgressService.runDailyAlertScan()` (`0 0 0 * * * Asia/Ho_Chi_Minh`) |

## 2. Mở rộng ngoài SRS v2.1 (Đã tích hợp & Ghi nhận nguồn)
- **Kho kiến thức V2 (`V2__exercise_knowledge_base.sql`):** 4 bảng `kb_sources`, `kb_movement_patterns` (9 nhóm), `kb_exercises` (58 bài/máy), `kb_faults` (33 lỗi sinh cơ học + cách sửa), giữ nguyên tương thích ngược với 11 bảng V1.
- **Thư viện bài tập & Lịch tập trình duyệt (`/atlas`):** Tra cứu 22 nhóm cơ, 13 dụng cụ và lưu lịch tập A/B cục bộ.
- **Nâng cấp Đợt 1–4 (Member / PT / Admin / Hardening):**
  - **Member:** Today Hub (deload + ghi chú PT), Video AI Lab 3 tab, so sánh phiên tư thế (`compare-latest`), hồ sơ & readiness (`V4`–`V11`).
  - **PT:** `Member360Drawer`, hàng đợi duyệt video/log, Blind Consensus (`PoseReviewService`) kèm kiểm soát phân công chống IDOR chéo PT.
  - **Admin:** Tải công việc PT (`assignedMemberCount` + `pendingVideoReviewCount`), chặn khóa PT đang có hội viên kèm chuyển nhanh 1 bước, Dashboard 3 khối (Vận hành / Chất lượng AI + lọc bất đồng AI↔PT / Audit Explorer xuất CSV UTF-8 BOM), KB Dry-run góc khớp & lịch sử chỉnh sửa luật.
  - **Chất lượng & Kiểm thử:** Backend `./gradlew test` xanh, Frontend Vitest (`48` files, `147` tests) + `vite build` xanh, 100% song ngữ VI/EN qua `useLocale()`, Docker Compose 3 container sẵn sàng.
- **Tái dùng kinh nghiệm hạ tầng:** Tham khảo cấu trúc triển khai Docker Compose + Cloudflare Tunnel và bố cục sơ đồ giải phẫu Mặt trước/Mặt sau từ dự án nhóm GymFlow; toàn bộ phần lõi phân tích hình học khung xương, Rule Engine, ẩn danh PII và đánh giá Precision/Recall được phát triển độc lập cho đồ án tốt nghiệp GymAI.
