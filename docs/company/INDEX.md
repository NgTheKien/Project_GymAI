# Mô hình Công ty GymAI — Kiến trúc Chia Ban (Modular Blueprint)

> **Nguồn chân lý duy nhất:** [`docs/SRS_v2.0.md`](../SRS_v2.0.md) (Phiên bản 2.1) · **Figma chốt:** `2FIjd6H6zyLNcj98Ipqhd2`
> **Mục tiêu:** Chia toàn bộ dự án thành **8 Ban độc lập**, mỗi Ban sở hữu rõ thư mục code, bảng DB, API và tiêu chí nghiệm thu riêng. Nhờ đó nhiều phiên AI/model (Gemini Neon, Carbon, Hydrogen, ...) hoặc lập trình viên có thể nhận từng Ban/Tuần làm song song, dễ sửa, dễ mở rộng mà không xung đột.

## Sơ đồ Tổ chức 8 Ban (Liên kết trực tiếp)

| Mã Ban | Tên Ban | Phạm vi SRS | Thư mục sở hữu | Tài liệu đặc tả | Tuần chính |
| :---: | :--- | :--- | :--- | :--- | :---: |
| **Ban 01** | Nền tảng & CSDL | `DEPLOY`, Flyway 11 bảng, CI | `backend/.../common/`, `db/migration/`, `compose*.yaml`, `.github/` | [01-ban-platform-db.md](./01-ban-platform-db.md) | Tuần 1, 6 |
| **Ban 02** | Xác thực, RBAC & Quản trị | `UC-01`, `UC-09`, `UC-10` | `backend/.../modules/{auth,user,admin}/`, `frontend/src/modules/{auth,admin}/` | [02-ban-auth-rbac.md](./02-ban-auth-rbac.md) | Tuần 1 |
| **Ban 03** | Phân tích Tư thế (Ảnh) | `UC-02` | `backend/.../modules/posture/`, `frontend/src/modules/posture/` | [03-ban-posture-vision.md](./03-ban-posture-vision.md) | Tuần 2 |
| **Ban 04** | Phân tích Video Kỹ thuật | `UC-03` | `backend/.../modules/video/`, `frontend/src/modules/video/` | [04-ban-video-biomechanics.md](./04-ban-video-biomechanics.md) | Tuần 3 |
| **Ban 05** | AI Agent Lv 10 & Nhật ký Tập | `UC-04`, Gemini Orchestrator | `backend/.../modules/{ai,workoutlog}/`, `frontend/src/modules/workoutlog/` | [05-ban-ai-agent-workout-log.md](./05-ban-ai-agent-workout-log.md) | Tuần 4 |
| **Ban 06** | Tiến độ 1RM & Cảnh báo | `UC-05`, `UC-11` (Scheduler) | `backend/.../modules/progress/`, `frontend/src/modules/progress/` | [06-ban-progress-scheduler.md](./06-ban-progress-scheduler.md) | Tuần 5 |
| **Ban 07** | PT Duyệt & Evaluation Set | `UC-06`, `UC-07`, `UC-08` | `backend/.../modules/pt/`, `frontend/src/modules/pt/` | [07-ban-pt-review-eval.md](./07-ban-pt-review-eval.md) | Tuần 5, 6 |
| **Ban 08** | Giao diện & Design System | Figma Dark Athletic Sage | `frontend/src/shared/` | [08-ban-frontend-design-system.md](./08-ban-frontend-design-system.md) | Tuần 1–6 |

## Lộ trình theo Tuần (Sprint Briefs)
- [Tuần 1 (14/12 – 20/12/2026): Khung dự án, DB 11 bảng, CI, Auth & Admin](../sprints/week-01.md)

## 5 Đổi mới đã chốt (áp dụng xuyên suốt Tuần 2–6, 100% trong phạm vi SRS v2.1)
1. **Chạm Rep → Tua đúng khung xương 2D (`SkeletonReplay`)** (Tuần 3 & 5 — Ban 04, Ban 07)
2. **Biểu đồ 1RM kèm dải mốc cảnh báo thông minh & thẻ `.beam` nổi bật** (Tuần 5 — Ban 06)
3. **Nhập nhật ký giọng nói tiếng Việt trực tiếp (`Web Speech API` `vi-VN`)** (Tuần 4 — Ban 05)
4. **Thẻ Explainable AI (tách bạch ngưỡng Rule Engine vs lời khuyên Gemini + đồng thuận PT)** (Tuần 2, 3, 6 — Ban 03, 04, 05, 07)
5. **Khung dẫn hướng đặt camera AR-style (`CameraGuide`) + kiểm tra đủ 33 khớp tại trình duyệt** (Tuần 2 & 3 — Ban 03, 04, 08)

## Quy tắc phối hợp đa Agent (Neon / Carbon / Hydrogen)
1. **Đọc trước khi code:** Mở đúng file Ban của mình + `CLAUDE.md` + mục liên quan trong `docs/SRS_v2.0.md`.
2. **Ranh giới sở hữu:** Chỉ sửa file trong thư mục Ban mình phụ trách. Nếu cần sửa hợp đồng chung (`common/`, `db/migration/`, `shared/`), mở PR riêng vào Ban 01 hoặc Ban 08.
3. **Nhánh Git riêng:** Mỗi Ban/tính năng chạy trên nhánh `feat/<UC>-<ten-ngan>` (ví dụ `feat/uc01-auth-jwt`), KHÔNG commit thẳng vào `main`.
4. **TDD bắt buộc:** Viết test trước → chạy test fail → viết code tối giản → chạy `./gradlew test` và `npm test` xanh toàn bộ rồi mới commit theo Conventional Commits.
5. **Bàn giao:** Cập nhật trạng thái trong file Ban và `docs/STATUS.md`, báo kèm commit SHA và `git status`.
