# Checklist Kiểm chứng SRS v2.1 (`srs-checklist.md`)

Tài liệu đối chiếu nhanh trước khi code từng Use Case và trước khi bảo vệ đồ án. Mọi mục đều bám sát `docs/SRS_v2.0.md` (Phiên bản 2.1).

---

## 1. Kiến trúc & Ràng buộc bất biến
- [x] Backend dùng Java 21 + Spring Boot 3 + **Gradle** + Spring Security JWT HS256 (`JWT_SECRET` ≥ 32 ký tự, hết hạn 24h).
- [x] Frontend dùng React 18 + TypeScript + Vite + Tailwind CSS + Recharts + `@mediapipe/pose` chạy trên client.
- [x] Database là **MySQL 8.0** (InnoDB, `utf8mb4`), quản lý lược đồ bằng **Flyway** (`V1`–`V11`, không dùng PostgreSQL).
- [x] LLM sử dụng **Gemini API** qua Spring `RestClient` (Structured Output JSON); có timeout 5s & Circuit Breaker/Fallback (`NFR-R01`).
- [x] Server tuyệt đối **không nhận và không lưu file ảnh/video gốc** (`BR-02`, `NFR-S05`).
- [x] Mọi dữ liệu ngày giờ theo **UTC+7** (`BR-10`).
- [ ] Đóng gói Docker Compose 3 container (`frontend` Nginx, `backend`, `db` MySQL) chạy ổn định trên VPS 2GB RAM + Cloudflare Tunnel HTTPS (`NFR-S08`, `NFR-R03`).
- [x] CI GitHub Actions chạy `gradle build`, `tsc`, `vite build`, `docker compose build`.

---

## 2. Cơ sở dữ liệu (11 bảng Flyway)
- [ ] `users` (`role`: MEMBER/TRAINER/ADMIN, `status`: ACTIVE/LOCKED, email UNIQUE, BCrypt cost 10).
- [ ] `member_profiles` (`user_id` PK/FK → `users.id`, `trainer_id` FK → `users.id` nullable, chiều cao/cân nặng/% mỡ).
- [ ] `trainer_profiles` (`user_id` PK/FK → `users.id`).
- [ ] `posture_analyses` (`view_type`: FRONT/SIDE, `keypoints_json`, `ratios_json`, `findings_json`, `ai_feedback`).
- [ ] `video_analyses` (`exercise`: SQUAT/BENCH_PRESS/DEADLIFT, `in_eval_set` DEFAULT FALSE, `status`: PENDING_REVIEW/APPROVED/REVISED/REJECTED/AUTO_APPROVED).
- [ ] `rep_results` (`depth_ok`, `knee_valgus`, `back_rounding`, `asymmetry`, `duration_ms`, `is_slow`, `ai_flagged` chỉ để hiển thị).
- [ ] `workout_sessions` (`parse_attempts`, `status`: PARSE_FAILED/PENDING_REVIEW/APPROVED/REVISED/REJECTED/AUTO_APPROVED).
- [ ] `workout_sets` (`exercise`, `weight_kg`, `set_no`, `reps`, `rpe` CHECK 1..10).
- [ ] `progress_alerts` (`type`: MISSED_SESSION/FAST_LOAD_INCREASE/PLATEAU, `is_read`).
- [ ] `video_labels` (UNIQUE KEY `uk_video_trainer_rep_error` trên `video_analysis_id`, `trainer_id`, `rep_index`, `error_type`).
- [ ] `audit_logs` (`actor_id`, `action`, `entity`, `entity_id`, `created_at`).

---

## 3. Quy tắc nghiệp vụ cốt lõi (BR-01 đến BR-14)
- [x] `BR-01`: Chỉ hỗ trợ `SQUAT`, `BENCH_PRESS`, `DEADLIFT` (mở rộng KB V2 giữ tương thích ngược).
- [x] `BR-02`: MediaPipe chạy trên trình duyệt; chỉ gửi `keypoints_json`.
- [x] `BR-03`: `PiiMaskingService` ẩn danh PII trước mọi lần gọi Gemini API.
- [x] `BR-04`: Có PT → `PENDING_REVIEW` (`MSG-06`); không có PT → `AUTO_APPROVED` (`MSG-10`).
- [x] `BR-05`: Scheduler 00:00 UTC+7 sinh 3 cảnh báo (bỏ tập ≥ 7 ngày, tăng tải > 10%/tuần, chững 1RM ≤ 1.5% trong ≥ 3 tuần).
- [x] `BR-06`: Công thức 1RM Epley: `weight * (1 + reps / 30)`.
- [x] `BR-07` & `BR-11`: Đăng ký mới luôn là `MEMBER`/`ACTIVE`; mật khẩu ≥ 8 ký tự (hoa, thường, số); sai email/mật khẩu cùng 1 thông báo `MSG-09`.
- [x] `BR-08`: Parse nhật ký retry tối đa 2 lần → `PARSE_FAILED` (`MSG-05`), sửa tay qua `PUT /api/v1/workout-logs/{id}`.
- [x] `BR-09`: `rpe` nguyên trong `[1, 10]`.
- [x] `BR-12`: Chỉ buổi tập `APPROVED`/`REVISED`/`AUTO_APPROVED` mới tính vào 1RM và cảnh báo.
- [x] `BR-13`: Chỉ Admin bật `in_eval_set`; 2–3 PT gắn nhãn ẩn danh; nhãn chuẩn theo Majority Voting (hòa thì loại rep).
- [x] `BR-14`: Tính Precision/Recall riêng cho 4 lỗi (`SHALLOW_DEPTH ↔ NOT depth_ok`, `KNEE_VALGUS`, `BACK_ROUNDING`, `ASYMMETRY`).

---

## 4. API Endpoints (22 endpoints trong SRS v2.1)
- [ ] Auth & User: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/users/me`, `PATCH /api/v1/users/me`.
- [ ] Posture & Video: `POST /api/v1/posture/analyze`, `POST /api/v1/video/analyze`, `GET /api/v1/video/analyses`.
- [ ] Workout Log & Progress: `POST /api/v1/workout-logs`, `PUT /api/v1/workout-logs/{id}`, `GET /api/v1/workout-logs`, `GET /api/v1/progress/metrics`.
- [ ] PT: `GET /api/v1/pt/members`, `GET /api/v1/pt/reviews/pending`, `PUT /api/v1/pt/reviews/videos/{id}`, `PUT /api/v1/pt/reviews/logs/{id}`, `GET /api/v1/pt/eval-videos`, `POST /api/v1/pt/labels`.
- [ ] Admin: `GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/{id}/status`, `POST /api/v1/admin/assignments`, `PATCH /api/v1/admin/video-analyses/{id}/eval-set`, `GET /api/v1/admin/dashboard`, `GET /api/v1/admin/accuracy-report`.

---

## 5. Chất lượng, Đánh giá & Bảo vệ
- [x] Bộ test TDD (unit + integration) đạt xanh (`./gradlew test`, Vitest `48` files / `147` tests).
- [x] Data Isolation đạt chuẩn: Member chỉ thấy dữ liệu của mình; PT chỉ thấy học viên được gán + Evaluation Set ẩn danh; `weight_kg`/`body_fat_pct` bảo mật theo `NFR-S04`.
- [x] Rate Limiting hoạt động: 60 req/phút/IP (API thường), 10 req/phút (API LLM) (`NFR-S06`).
- [ ] Evaluation Set (~20–30 video chọn lọc chất lượng) được 2–3 PT gắn nhãn đầy đủ và xuất được báo cáo Precision/Recall thật.
- [ ] Deploy chạy ổn định HTTPS trên VPS (`/actuator/health` = UP), có báo cáo đồ án, `README.md`, slide & video demo.
