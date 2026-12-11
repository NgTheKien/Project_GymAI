# Trạng thái Dự án GymAI (`STATUS.md`)

- **Cập nhật lần cuối:** 11/12/2026
- **Người thực hiện:** Nguyễn Thế Kiên · **GVHD:** Ngọ Văn Quý
- **Lộ trình:** 8 tuần (`14/12/2026` – `07/02/2027`), 20 giờ/tuần (quỹ 160 giờ, kế hoạch 148 giờ)
- **Trạng thái tổng thể:** Đã chốt SRS v2.1 & bảng quản lý 8 tuần; chuẩn bị khởi chạy **Tuần 1** (`14/12/2026`).

---

## 1. Mốc nền tảng & Tài liệu
| Hạng mục | Trạng thái | Ghi chú |
| :--- | :---: | :--- |
| SRS v2.1 (`docs/SRS_v2.0.md`) | Đã chốt & merge vào `main` | Đang bổ sung 3 điểm API + chốt Gemini/Gradle/8 tuần qua PR |
| `CLAUDE.md` (quy tắc làm việc) | Đã tạo | Đồng bộ toàn bộ sự thật cố định & quyết định tech stack |
| `docs/srs-checklist.md` | Đã tạo | Dùng kiểm tra từng UC & điều kiện bảo vệ |
| Google Sheet quản lý dự án | Đang đồng bộ 8 tuần | 30 task / 148h ≤ 160h, 0 tuần quá tải |
| Source code (BE / FE / Flyway / Docker / CI) | Chưa bắt đầu | Khởi tạo trong Tuần 1 (`14/12/2026`) |

---

## 2. Tiến độ theo Use Case (11 UC)
| Mã UC | Tên Use Case | Tuần dự kiến | Backend | Frontend | TDD Tests | Trạng thái |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| `UC-01` | Xác thực JWT, RBAC & Hồ sơ cơ thể | 1 | Chưa | Chưa | Chưa | Chưa bắt đầu |
| `UC-09` | Admin phân công PT cho Member | 1 | Chưa | Chưa | Chưa | Chưa bắt đầu |
| `UC-10` | Admin khóa / mở khóa tài khoản | 1 | Chưa | Chưa | Chưa | Chưa bắt đầu |
| `UC-02` | Phân tích tư thế từ ảnh (FRONT/SIDE) | 2 | Chưa | Chưa | Chưa | Chưa bắt đầu |
| `UC-03` | Phân tích video 3 bài (`SQUAT`/`BENCH_PRESS`/`DEADLIFT`) | 3 | Chưa | Chưa | Chưa | Chưa bắt đầu |
| `UC-04` | Nhật ký tập tiếng Việt (PII + Gemini JSON + sửa tay) | 4 | Chưa | Chưa | Chưa | Chưa bắt đầu |
| `UC-05` | Tiến độ 1RM Epley (Recharts) & Cảnh báo | 5 | Chưa | Chưa | Chưa | Chưa bắt đầu |
| `UC-06` | PT duyệt / sửa / từ chối + `SkeletonReplay` 2D | 5 | Chưa | Chưa | Chưa | Chưa bắt đầu |
| `UC-11` | Scheduler 00:00 UTC+7 sinh 3 loại cảnh báo | 5 | Chưa | Chưa | Chưa | Chưa bắt đầu |
| `UC-07` | PT gắn nhãn ẩn danh Evaluation Set (`video_labels`) | 6 | Chưa | Chưa | Chưa | Chưa bắt đầu |
| `UC-08` | Dashboard Admin/PT & Báo cáo Precision/Recall | 6 | Chưa | Chưa | Chưa | Chưa bắt đầu |

---

## 3. Việc tiếp theo (Tuần 1: 14/12 – 20/12/2026)
1. Merge PR cập nhật SRS v2.1 + `CLAUDE.md` + `STATUS.md` + `srs-checklist.md`.
2. Tạo nhánh `feat/setup-project-skeleton`: dựng khung Gradle Spring Boot 3 (Java 21) + React 18/Vite + Flyway 11 bảng MySQL 8 + Docker Compose + GitHub Actions CI.
3. Tạo nhánh `feat/UC-01-auth-profile`: triển khai Auth JWT HS256, BCrypt, `BR-11`, RBAC 2 lớp và hồ sơ cơ thể theo TDD.
4. Tạo nhánh `feat/UC-09-UC-10-admin-users`: triển khai quản lý user, khóa/mở tài khoản và phân công PT.
