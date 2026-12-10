# TÀI LIỆU ĐẶC TẢ YÊU CẦU PHẦN MỀM (SRS) - GymAI v2.0

## 1. Kiểm soát tài liệu

| Dự án | GymAI - Hệ thống Phân tích Kỹ thuật Tập Gym (AI Pose) |
| :--- | :--- |
| **Mã tài liệu** | `GymAI_SRS` |
| **Phiên bản** | 2.0 |
| **Ngày lập** | 10/12/2026 |
| **Trạng thái** | DRAFT |

### Lịch sử phiên bản
| Phiên bản | Ngày | Người thực hiện | Mô tả |
| :--- | :--- | :--- | :--- |
| 1.0 | 09/12/2026 | Nguyen The Kien | Khởi tạo khung tài liệu cơ bản |
| 2.0 | 10/12/2026 | Nguyen The Kien | Đặc tả chi tiết theo template PhimBooking |

---

## 1. GIỚI THIỆU
### 1.1 Mục đích
Tài liệu mô tả chi tiết yêu cầu phần mềm cho hệ thống **GymAI**, phục vụ công tác thiết kế, lập trình, kiểm thử và bảo vệ đồ án.

### 1.2 Phạm vi
- **In-scope:** 3 bài tập (Squat, Bench Press, Deadlift), góc camera cố định, phân tích từ video/ảnh (MediaPipe), ghi nhật ký NL, dashboard tiến độ, PT review loop.
- **Out-of-scope:** Các bài tập máy, đánh giá cơ thể thời gian thực (real-time streaming), thanh toán tự động, chẩn đoán y khoa.

### 1.3 Tổng quan ứng dụng
| Phân hệ | Công nghệ | Vai trò |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, MediaPipe | MEMBER, TRAINER |
| **Backend** | Spring Boot 3, Java 21, Security JWT | ADMIN |
| **Database** | MySQL 8, Flyway | |
| **DevOps** | Docker Compose, Nginx, Cloudflare Tunnel | |

### 1.4 Thuật ngữ
- **SRS:** Software Requirement Specification.
- **UC:** Use Case.
- **ERD:** Entity Relationship Diagram.
- **JWT:** JSON Web Token (xác thực).
- **PII:** Personally Identifiable Information (thông tin định danh).
- **Keypoint:** Tọa độ khớp xương.
- **Rep:** Một lần thực hiện động tác (repetition).

---

## 2. YÊU CẦU TỔNG THỂ
### 2.1 Sơ đồ quan hệ đối tượng (ERD)

```mermaid
erDiagram
    users ||--o{ member_profiles : "role MEMBER"
    users ||--o{ trainer_profiles : "role TRAINER"
    users ||--o{ video_analyses : "reviewer"
    users ||--o{ workout_sessions : "owner"
    member_profiles ||--o{ workout_sessions : "1-N"
    member_profiles ||--o{ posture_analyses : "1-N"
    member_profiles ||--o{ video_analyses : "1-N"
    member_profiles ||--o{ progress_alerts : "1-N"
    video_analyses ||--o{ rep_results : "1-N"
    video_analyses ||--o{ video_labels : "1-N"
    workout_sessions ||--o{ workout_sets : "1-N"
```

*Các thực thể chính: `users`, `member_profiles`, `trainer_profiles`, `posture_analyses`, `video_analyses`, `rep_results`, `workout_sessions`, `workout_sets`, `progress_alerts`, `video_labels`, `audit_logs`.*

### 2.2 Use Case tổng quan
| Tác nhân | Mô tả | Use Case liên quan |
| :--- | :--- | :--- |
| **Khách** | Người chưa có tài khoản | UC-01 (Đăng ký/đăng nhập) |
| **Member** | Hội viên sử dụng hệ thống | UC-02, 03, 04, 05 |
| **Trainer** | PT quản lý hội viên | UC-06, 07, 09 |
| **Admin** | Quản trị hệ thống | UC-10 |
| **Scheduler** | Hệ thống tự động | UC-11 |

### 2.3 Sơ đồ luồng (Ví dụ: Luồng phân tích video)
1. MEMBER upload video → Client chạy MediaPipe → Server lưu `video_analyses` (PENDING_REVIEW).
2. Server gọi LLM (ẩn danh PII) → tính/giải thích metric.
3. PT nhận thông báo → Duyệt/sửa nhận xét (`video_analyses` → APPROVED/REVISED).
4. MEMBER nhận phản hồi.

### 2.4 Sơ đồ chuyển trạng thái (State Diagram)
```mermaid
stateDiagram-v2
    [*] --> PENDING_REVIEW
    PENDING_REVIEW --> APPROVED : PT Duyệt
    PENDING_REVIEW --> REJECTED : PT từ chối
    APPROVED --> REVISED : PT chỉnh sửa
    REVISED --> APPROVED
```

### 2.5 Phân quyền
- **Dữ liệu:** `Member` chỉ thấy dữ liệu của chính mình. `Trainer` chỉ thấy dữ liệu của hội viên mình phụ trách. `Admin` xem toàn bộ.
- **Phân quyền truy cập:** Dùng `@PreAuthorize` kết hợp Scope check.

### 2.6 Site Map (Route)
- `/`: Công khai.
- `/login`, `/register`: Auth.
- `/app/profile`, `/app/posture`, `/app/video`, `/app/logs`, `/app/progress`, `/app/alerts`: Member.
- `/pt/members`, `/pt/reviews`, `/pt/labels`: Trainer.
- `/admin/...`: Admin.

### 2.7 Quy tắc nghiệp vụ (BR)
- **BR-01:** Chỉ 3 bài tập (Squat, Bench, Deadlift).
- **BR-02:** MediaPipe chạy client, server chỉ nhận keypoints.
- **BR-03:** Ẩn danh PII trước khi gọi LLM.
- **BR-04:** PT duyệt trước khi lưu kết quả phân tích chính thức.
- **BR-05:** Tăng tạ > 10%/tuần sẽ bị cảnh báo (Progress Alert).

### 2.8 NFR
- **NFR-01:** Phản hồi < 500ms.
- **NFR-02:** MediaPipe phụ thuộc sức mạnh thiết bị client (Client-side performance).

---

## 3. YÊU CẦU CHỨC NĂNG (PHẦN 3: CHI TIẾT USE CASE)

### UC-01: Xác thực người dùng (Auth)
- **Đặc tả:** Đăng ký tài khoản mới (luôn là MEMBER), đăng nhập nhận JWT.
- **Luồng ngoại lệ:** Email đã tồn tại, sai mật khẩu, tài khoản bị khóa (Admin).
- **Trường dữ liệu:** `email` (PK), `password_hash`, `role`, `status`.

### UC-02: Chụp ảnh tư thế (Posture Analysis)
- **Đặc tả:** MEMBER upload ảnh tư thế (Side/Front), MediaPipe tính tỷ lệ cơ thể.
- **Trigger:** Người dùng muốn kiểm tra tư thế.
- **Post-condition:** Bản ghi `posture_analyses` lưu kết quả phân tích AI.

### UC-03: Phân tích kỹ thuật video (Video Analysis)
- **Đặc tả:** MEMBER upload video, chọn bài tập, hệ thống trích xuất keypoints và tính lỗi.
- **Trigger:** Người dùng upload video.
- **Pre-condition:** Video đúng định dạng, MediaPipe nhận diện được khớp.
- **Luồng ngoại lệ:** Góc quay sai (không nhận diện khớp), video quá ngắn/dài, AI không parse được.

### UC-04: Nhật ký tập (Workout Log)
- **Đặc tả:** MEMBER nhập câu nói, LLM parse JSON, lưu `workout_sessions`.
- **Luồng ngoại lệ:** JSON sai cấu trúc (hệ thống retry 2 lần, sau đó lưu trạng thái PARSE_FAILED để người dùng sửa tay).

### UC-05: Theo dõi tiến độ & Cảnh báo (Progress & Alerts)
- **Đặc tả:** Scheduler quét lịch sử, tính 1RM, sinh `progress_alerts` nếu tăng tạ bất thường (>10%) hoặc bị chững (plateau).

### UC-09: Phân công PT cho hội viên
- **Đặc tả:** ADMIN hoặc PT gán `trainer_id` cho `member_profiles`. PT chỉ thấy dữ liệu của các hội viên được gán.

### UC-10: Khóa/mở tài khoản
- **Đặc tả:** ADMIN thay đổi `status` của tài khoản `users` giữa `ACTIVE` và `LOCKED`.

### UC-11: Sinh cảnh báo tiến bộ (Scheduler)
- **Đặc tả:** Tác vụ chạy định kỳ mỗi đêm, phân tích dữ liệu tạ, sinh cảnh báo cho member.

---

## 4. COMPONENT & THÔNG BÁO

### 4.1 Bảng thông báo (MSG)
- **MSG-01 (Success):** "Đã lưu nhật ký thành công!"
- **MSG-02 (Error):** "Không thể nhận diện động tác, vui lòng kiểm tra góc quay."
- **MSG-03 (Warning):** "Bạn đã chững tạ quá 3 tuần, hãy thử điều chỉnh cường độ."

### 4.2 Shared Components
- `CameraGuide`: Khung overlay hướng dẫn quay video.
- `PoseOverlay`: Render skeleton khớp xương lên video.
- `ReviewCard`: Giao diện PT duyệt (Approve/Reject).

---

## 5. LINK ISSUE (Sprint Plan 4 tuần)
| UC | Công việc | Phân công | Trạng thái |
| :--- | :--- | :--- | :--- |
| UC-01,02 | Xây dựng Auth & Pose | Dev 1 | PENDING |
| UC-03,04 | Xây dựng Analysis Engine | Dev 2 | PENDING |
| UC-05,09 | Dashboard & Alerts | Dev 1 | PENDING |
| UC-10,11 | Quản trị & Scheduler | Dev 2 | PENDING |

---

## 6. VẤN ĐỀ MỞ (OPEN ISSUES)
1. **Video Storage:** Không lưu video gốc trên server. PT duyệt dựa trên khung xương dựng từ keypoints.
2. **Hội viên chưa có PT:** Nhật ký vẫn lưu, PT-Review tự động Approve nếu trống `trainer_id`.
3. **Mã lỗi:** Đã định nghĩa lại mã lỗi để tránh nhầm lẫn.
