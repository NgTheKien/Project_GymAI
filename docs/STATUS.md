# Trạng thái Dự án GymAI (`STATUS.md`)

- **Cập nhật lần cuối:** 16/12/2026 (theo nhánh `feat/uc03-video-biomechanics`, commit `1efbac1`)
- **Người thực hiện:** Nguyễn Thế Kiên · **GVHD:** Ngọ Văn Quý
- **Lộ trình:** 8 tuần (`14/12/2026` – `07/02/2027`), 20 giờ/tuần (quỹ 160 giờ, kế hoạch 148 giờ)
- **Trạng thái tổng thể:** Tuần 1. Đã dựng khung dự án và có code cho 10/11 UC (vượt kế hoạch, làm trước UC của tuần 2–6). Còn thiếu: Scheduler UC-11, dữ liệu đánh giá thật cho UC-07/UC-08, kiểm thử đầu-cuối và triển khai bản chạy thật.

> Quy ước cột: **Có** = đã có code trên nhánh; **Một phần** = có code nhưng lệch SRS hoặc thiếu một phần; **Chưa** = chưa có; **?** = chưa xác minh.

---

## 1. Mốc nền tảng & Tài liệu
| Hạng mục | Trạng thái | Ghi chú |
| :--- | :---: | :--- |
| SRS v2.1 (`docs/SRS_v2.0.md`) | Đã chốt & merge vào `main` | PR #1, #2 (11/12) |
| `CLAUDE.md` (quy tắc làm việc) | Cần cập nhật | Ghi Tailwind, Recharts, `@mediapipe/pose` nhưng `package.json` không có; MediaPipe đang tải từ CDN lúc chạy (`tasks-vision 0.10.14`) |
| `docs/srs-checklist.md` | Đã tạo | |
| Google Sheet quản lý dự án | Cần đồng bộ | Đánh dấu các task đã làm trước hạn |
| Khung Backend (Spring Boot 3, Java 21, Gradle) | Xong | `0db78d4` (12/12) |
| Flyway 11 bảng MySQL 8 | Xong | `0db78d4` |
| Khung Frontend (React 18 + Vite 6, code-split theo module) | Xong | `0db78d4`, `1efbac1` |
| Docker Compose / GitHub Actions CI | Có cấu hình | Chưa triển khai bản chạy thật |
| Hệ màu giao diện | Cần chốt | Đã đổi nhiều lần 12–14/12; chốt một hệ trong tài liệu ban 08 |

---

## 2. Tiến độ theo Use Case (11 UC)
| Mã UC | Tên Use Case | Tuần KH | Backend | Frontend | Test | Trạng thái | Commit / ghi chú |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `UC-01` | Xác thực JWT, RBAC & Hồ sơ cơ thể | 1 | Có | Có | ? | Đã có code | `a7744be`, sửa điều hướng PT `3a49899` |
| `UC-09` | Admin phân công PT cho Member | 1 | Có | Có | ? | Đã có code | `a7744be` |
| `UC-10` | Admin khóa / mở khóa tài khoản | 1 | Có | Có | ? | Đã có code | `a7744be` |
| `UC-02` | Phân tích tư thế từ ảnh (FRONT/SIDE) | 2 | Có | Có | ? | Đã có code | `b23109c` (Posture Rule Engine, CameraGuide, PoseOverlay) |
| `UC-03` | Phân tích video 3 bài (`SQUAT`/`BENCH_PRESS`/`DEADLIFT`) | 3 | Có | Có | ? | Đã có code | `1ff2582` (Video Rule Engine, `/api/v1/video/*`, SkeletonReplay) |
| `UC-04` | Nhật ký tập tiếng Việt (PII + Gemini JSON + sửa tay) | 4 | Có | Có | Có | Đã có code | `1efbac1`; `WorkoutIntegrationTest`, `workoutApi.test.ts` |
| `UC-05` | Tiến độ 1RM Epley & Cảnh báo | 5 | Một phần | Có | Có | Lệch SRS | `1efbac1`; ngưỡng cảnh báo khác SRS (xem mục 3); biểu đồ chưa dùng Recharts |
| `UC-06` | PT duyệt / sửa / từ chối + `SkeletonReplay` 2D | 5 | Có | Có | Có | Đã có code | `1efbac1`; `PtAndEvalIntegrationTest` |
| `UC-11` | Scheduler 00:00 UTC+7 sinh 3 loại cảnh báo | 5 | **Chưa** | — | Chưa | **Chưa làm** | Hiện cảnh báo chỉ được tính khi hội viên mở trang cảnh báo; chưa có `@Scheduled` |
| `UC-07` | PT gắn nhãn ẩn danh Evaluation Set (`video_labels`) | 6 | Có | Có | Có | Đã có code | `1efbac1`; BR-13 đa số ≥ 2 PT, bỏ mẫu hoà |
| `UC-08` | Dashboard Admin/PT & Báo cáo Precision/Recall | 6 | Có | Có | ? | Chờ dữ liệu thật | `EvalService.computeAiAccuracyMetrics` tính TP/FP/FN, Precision, Recall, F1; hiện chỉ có 1 video mẫu từ `DevDataSeeder` |

---

## 3. Điểm lệch SRS cần xử lý
| # | Nội dung | Code hiện tại | SRS v2.1 | Việc cần làm |
| :---: | :--- | :--- | :--- | :--- |
| 1 | Cảnh báo bỏ tập | ≥ 5 ngày | ≥ 7 ngày | Sửa hằng số hoặc cập nhật SRS (ghi lý do) |
| 2 | Cảnh báo chững tạ | 3 buổi liên tiếp, 1RM dao động ≤ 1,0 kg | ≥ 3 tuần, tăng < 1,5% | Chọn một định nghĩa, đồng bộ code + SRS + test |
| 3 | Thời điểm sinh cảnh báo | Khi gọi API danh sách cảnh báo | Scheduler 00:00 UTC+7 | Làm UC-11 |
| 4 | Thư viện frontend | Không có Tailwind/Recharts; MediaPipe qua CDN | `CLAUDE.md` ghi cố định | Sửa `CLAUDE.md` hoặc cài đúng thư viện; cân nhắc đóng gói model MediaPipe |
| 5 | Tính năng ngoài 11 UC | Command Palette, ShareCard, TempoMetronome, Big3SymmetryRadar, WelcomeWizard… | Không có | Ghi vào SRS mục "Đề xuất mở rộng" hoặc gỡ |
| 6 | Thành phần tái dùng | MuscleMap lấy từ GymFlow (`f0798d0`) | — | Ghi nguồn trong báo cáo đồ án |

---

## 4. Việc tiếp theo (Tuần 1–2: 14/12 – 27/12/2026)
1. Tách PR #3 thành các PR theo UC (hoặc ghi rõ phạm vi từng UC trong mô tả PR) rồi merge.
2. Làm **UC-11**: `@EnableScheduling`, job `cron = "0 0 0 * * *"`, `zone = "Asia/Ho_Chi_Minh"`, tái dùng luật trong `ProgressService`; viết test.
3. Chốt ngưỡng cảnh báo (mục 3.1, 3.2) và cập nhật SRS + test cho khớp.
4. Viết/kiểm tra test cho UC-01, 02, 03, 09, 10 (đang đánh dấu `?`).
5. Liên hệ 2–3 PT, quay 20–30 video đủ 3 bài và 4 lỗi để chạy UC-07/UC-08 bằng dữ liệu thật.
6. Cập nhật `CLAUDE.md`, chốt hệ màu, dừng thêm tính năng giao diện ngoài SRS.
7. Triển khai bản chạy thật (Docker Compose + Cloudflare Tunnel), sao lưu DB trước mỗi lần deploy.
