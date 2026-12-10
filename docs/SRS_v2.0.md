# Tài liệu Đặc tả Yêu cầu Phần mềm (SRS)
## Hệ thống Trợ lý Phân tích Kỹ thuật Tập Gym — GymAI

- **Mã tài liệu:** `GymAI_SRS`
- **Phiên bản:** 2.0
- **Ngày lập:** 10/12/2026
- **Trạng thái:** DRAFT
- **Mã nguồn:** [https://github.com/NgTheKien/Project_GymAI](https://github.com/NgTheKien/Project_GymAI)

### Lịch sử phiên bản
| Phiên bản | Ngày | Người thực hiện | Mô tả |
| :--- | :--- | :--- | :--- |
| 1.0 | 09/12/2026 | Nguyễn Thế Kiên | Khởi tạo khung tài liệu cơ bản |
| 2.0 | 10/12/2026 | Nguyễn Thế Kiên | Đặc tả chi tiết theo template PhimBooking, chuẩn hóa ERD, phân quyền và các Use Case PT/Admin |

---

## 1. Giới thiệu
### 1.1 Mục đích
Tài liệu này mô tả chi tiết các yêu cầu chức năng, phi chức năng, mô hình dữ liệu và đặc tả API cho hệ thống **GymAI** — nền tảng trợ lý phân tích kỹ thuật tập gym tích hợp AI (MediaPipe Pose trên client + LLM giải thích), ghi nhật ký tập bằng ngôn ngữ tự nhiên, theo dõi tiến độ và vòng review của huấn luyện viên (PT).

### 1.2 Phạm vi hệ thống
- **In-scope (Trong phạm vi):**
  - Quản lý tài khoản và phân quyền 3 vai trò (MEMBER, TRAINER, ADMIN).
  - Quản lý hồ sơ hội viên, thông số cơ thể và chỉ định PT.
  - Trích xuất keypoints động tác qua MediaPipe ở client (Squat, Bench Press, Deadlift), gửi keypoints JSON lên server tính toán và LLM diễn đạt lại.
  - Ghi nhật ký tập bằng câu nói tự nhiên (parse thành JSON qua LLM, ẩn danh PII).
  - Vòng review của PT (Duyệt/sửa kết quả, gắn nhãn đo độ chính xác so với chuẩn PT).
  - Theo dõi tiến độ (biểu đồ 1RM tính theo công thức Epley, cảnh báo chững tạ/bỏ tập).
- **Out-of-scope (Ngoài phạm vi):**
  - Đánh giá cấu trúc gen/xương phức tạp, tư vấn dinh dưỡng tự động chuyên sâu.
  - Phân tích real-time qua webcam trực tiếp (chỉ hỗ trợ upload video/ảnh quay sẵn góc cố định).
  - Hệ thống thanh toán trực tuyến qua cổng thanh toán thật (VNPay/Momo).
  - Gửi email thật qua SMTP server thương mại (dùng mock logger ở môi trường dev).
  - Ứng dụng di động native (chỉ phát triển web app responsive).

### 1.3 Tổng quan ứng dụng
| Phân hệ | Công nghệ / Thành phần | Vai trò chi tiết |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS | Giao diện người dùng, chạy MediaPipe Pose trích xuất keypoints từ video/ảnh trên client |
| **Backend** | Java 21, Spring Boot 3.x (Spring Web, Security, Data JPA) | Xử lý business logic, tính toán metric từ keypoints, quản lý session và phân quyền |
| **AI/LLM module** | OpenAI/Gemini API (RestClient, Structured Outputs) | Parse nhật ký câu nói tự nhiên thành JSON, diễn đạt lại kết quả metric kỹ thuật đã tính sẵn |
| **Cơ sở dữ liệu** | MySQL 8, Flyway Migration | Lưu trữ thông tin tài khoản, hồ sơ, nhật ký và kết quả phân tích |
| **DevOps** | Docker Compose, Nginx, Cloudflare Tunnel | Đóng gói và triển khai ứng dụng lên VPS 2GB RAM |

### 1.4 Thuật ngữ và viết tắt
| Thuật ngữ | Giải thích |
| :--- | :--- |
| **RBAC** | Role-Based Access Control — Kiểm soát truy cập dựa trên vai trò |
| **JWT** | JSON Web Token — Chuẩn token xác thực người dùng |
| **PII** | Personally Identifiable Information — Thông tin định danh cá nhân (Họ tên, SĐT, Email) |
| **Keypoint** | Tọa độ các khớp xương (x, y, z, visibility) trích xuất từ MediaPipe |
| **Rep** | Repetition — Một lần thực hiện hoàn chỉnh một động tác |
| **1RM** | One Rep Max — Sức mạnh tối đa có thể thực hiện trong 1 lần (Công thức Epley: $\text{1RM} = \text{weight} \times (1 + \frac{\text{reps}}{30})$) |
| **ERD** | Entity Relationship Diagram — Sơ đồ quan hệ thực thể |
| **UC** | Use Case — Trường hợp sử dụng |

---

## 2. Yêu cầu tổng quan
### 2.1 Sơ đồ quan hệ đối tượng (ERD) và Từ điển dữ liệu (11 bảng)

```mermaid
erDiagram
    users ||--o| member_profiles : "1-1"
    users ||--o| trainer_profiles : "1-1"
    trainer_profiles ||--o{ member_profiles : "trainer_id (1-N)"
    member_profiles ||--o{ workout_sessions : "1-N"
    member_profiles ||--o{ posture_analyses : "1-N"
    member_profiles ||--o{ video_analyses : "1-N"
    member_profiles ||--o{ progress_alerts : "1-N"
    video_analyses ||--o{ rep_results : "1-N"
    video_analyses ||--o{ video_labels : "1-N"
    workout_sessions ||--o{ workout_sets : "1-N"
    users ||--o{ video_analyses : "reviewed_by"
    users ||--o{ workout_sessions : "reviewed_by"
    users ||--o{ video_labels : "trainer_id"
    users ||--o{ audit_logs : "actor_id"
```

#### Chi tiết 11 bảng CSDL:
1. **`users`**: `id` (BIGINT PK), `email` (VARCHAR(150) UNIQUE NOT NULL), `password_hash` (VARCHAR(255) NOT NULL), `full_name` (VARCHAR(120) NOT NULL), `role` (ENUM('MEMBER','TRAINER','ADMIN') NOT NULL), `status` (ENUM('ACTIVE','LOCKED') NOT NULL DEFAULT 'ACTIVE'), `created_at`, `updated_at` (TIMESTAMP).
2. **`member_profiles`**: `user_id` (BIGINT PK/FK -> users.id), `height_cm` (INT), `weight_kg` (DECIMAL(5,2)), `body_fat_pct` (DECIMAL(4,2)), `gender` (ENUM('MALE','FEMALE','OTHER')), `birth_year` (INT), `trainer_id` (BIGINT FK -> users.id, nullable).
3. **`trainer_profiles`**: `user_id` (BIGINT PK/FK -> users.id), `specialty` (VARCHAR(100)), `bio` (TEXT).
4. **`posture_analyses`**: `id` (BIGINT PK), `member_id` (BIGINT FK -> users.id), `view_type` (ENUM('FRONT','SIDE')), `keypoints_json` (JSON), `ratios_json` (JSON), `findings_json` (JSON), `ai_feedback` (TEXT), `created_at` (TIMESTAMP).
5. **`video_analyses`**: `id` (BIGINT PK), `member_id` (BIGINT FK -> users.id), `exercise` (ENUM('SQUAT','BENCH_PRESS','DEADLIFT')), `fps` (INT), `frame_count` (INT), `keypoints_json` (JSON), `rep_count` (INT), `ai_feedback` (TEXT), `final_feedback` (TEXT), `status` (ENUM('PENDING_REVIEW','APPROVED','REVISED','REJECTED','AUTO_APPROVED')), `reviewed_by` (BIGINT FK -> users.id, nullable), `reviewed_at` (TIMESTAMP), `created_at` (TIMESTAMP).
6. **`rep_results`**: `id` (BIGINT PK), `video_analysis_id` (BIGINT FK -> video_analyses.id ON DELETE CASCADE), `rep_index` (INT), `depth_ok` (BOOLEAN), `knee_valgus` (BOOLEAN), `back_rounding` (BOOLEAN), `asymmetry` (BOOLEAN), `duration_ms` (INT), `is_slow` (BOOLEAN), `ai_flagged` (BOOLEAN).
7. **`workout_sessions`**: `id` (BIGINT PK), `member_id` (BIGINT FK -> users.id), `session_date` (DATE), `raw_text` (TEXT), `parsed_json` (JSON), `parse_attempts` (INT), `status` (ENUM('PARSE_FAILED','PENDING_REVIEW','APPROVED','REJECTED','AUTO_APPROVED')), `reviewed_by` (BIGINT FK -> users.id, nullable), `reviewed_at` (TIMESTAMP), `created_at` (TIMESTAMP).
8. **`workout_sets`**: `id` (BIGINT PK), `session_id` (BIGINT FK -> workout_sessions.id ON DELETE CASCADE), `exercise` (VARCHAR(50)), `weight_kg` (DECIMAL(5,2)), `set_no` (INT), `reps` (INT), `rpe` (INT CHECK (rpe BETWEEN 1 AND 10)).
9. **`progress_alerts`**: `id` (BIGINT PK), `member_id` (BIGINT FK -> users.id), `type` (ENUM('MISSED_SESSION','FAST_LOAD_INCREASE','PLATEAU')), `message` (TEXT), `is_read` (BOOLEAN DEFAULT FALSE), `created_at` (TIMESTAMP).
10. **`video_labels`**: `id` (BIGINT PK), `video_analysis_id` (BIGINT FK -> video_analyses.id), `trainer_id` (BIGINT FK -> users.id), `rep_index` (INT), `error_type` (ENUM('SHALLOW_DEPTH','KNEE_VALGUS','BACK_ROUNDING','ASSYMETRY')), `is_error` (BOOLEAN).
11. **`audit_logs`**: `id` (BIGINT PK), `actor_id` (BIGINT FK -> users.id), `action` (VARCHAR(100)), `entity` (VARCHAR(50)), `entity_id` (BIGINT), `created_at` (TIMESTAMP).

### 2.2 Các bên liên quan và Use Case tổng quan
| Tác nhân | Mô tả vai trò | Use Case liên quan |
| :--- | :--- | :--- |
| **Khách (Guest)** | Người dùng vãng lai chưa có tài khoản | UC-01 |
| **Hội viên (Member)** | Người tập gym trực tiếp sử dụng hệ thống để ghi log và phân tích kỹ thuật | UC-01, UC-02, UC-03, UC-04, UC-05 |
| **Huấn luyện viên (Trainer)** | PT quản lý hội viên, duyệt bài tập, gắn nhãn đánh giá độ chính xác | UC-01, UC-06, UC-07, UC-08 |
| **Quản trị viên (Admin)** | Quản lý toàn hệ thống, phân công PT, khóa/mở tài khoản | UC-01, UC-09, UC-10 |
| **Hệ thống tự động (Scheduler)** | Tác nhân chạy ngầm quét dữ liệu sinh cảnh báo | UC-11 |

### 2.3 Sơ đồ luồng (Flowcharts)
#### a. Luồng phân tích video kỹ thuật:
```mermaid
sequenceDiagram
    participant M as Member (Client)
    participant S as Server
    participant AI as LLM Gateway
    participant T as Trainer

    M->>M: Chạy MediaPipe trích xuất Keypoints JSON
    M->>S: Gửi Keypoints JSON + Bài tập
    S->>S: Tính toán metric (độ sâu, gối đổ...)
    S->>AI: Gửi metrics (Đã ẩn danh PII nếu có)
    AI-->>S: Trả về JSON diễn đạt lại góp ý
    alt Hội viên có PT (`trainer_id` != null)
        S->>S: Lưu trạng thái PENDING_REVIEW
        T->>S: Xem skeleton replay, duyệt/sửa nhận xét
        S->>S: Chuyển APPROVED hoặc REVISED
    else Hội viên chưa có PT
        S->>S: Tự động chuyển AUTO_APPROVED
    end
    S-->>M: Trả kết quả hoàn thiện
```

#### b. Luồng nhật ký tập câu nói tự nhiên:
```mermaid
sequenceDiagram
    participant M as Member
    participant S as Server
    participant AI as LLM Gateway
    participant T as Trainer

    M->>S: Gửi câu nói tự nhiên ("Squat 80kg 5x5...")
    S->>S: PiiMaskingService ẩn danh PII
    S->>AI: Gửi câu nói đã ẩn danh + Prompt cấu trúc JSON
    AI-->>S: Trả JSON danh sách set/rep
    S->>S: Validate Jackson + Bean Validation
    alt JSON hợp lệ & Retry thành công
        alt Có PT
            S->>S: Lưu PENDING_REVIEW -> PT duyệt
        else Không có PT
            S->>S: Lưu AUTO_APPROVED
        end
    else Thất bại sau 2 lần retry
        S->>S: Lưu PARSE_FAILED -> Member tự sửa thủ công trên UI
    end
```

### 2.4 Sơ đồ chuyển trạng thái (State Diagrams)
- **`video_analyses.status` & `workout_sessions.status`:**
  `PARSE_FAILED` / `PENDING_REVIEW` ──▶ `APPROVED` (PT duyệt nguyên văn) | `REVISED` (PT sửa) | `REJECTED` (Từ chối)
  *(Nhánh tự động: Nếu không có PT, tự động chuyển `AUTO_APPROVED`)*
- **`users.status`:**
  `ACTIVE` ⇄ `LOCKED` (Admin thao tác)

### 2.5 Phân quyền
#### 2.5.1 Ma trận phân quyền UC × Vai trò
| Mã UC | Tên Use Case | Khách | Member | Trainer | Admin | Scheduler |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| UC-01 | Đăng ký / Đăng nhập | x | x | x | x | |
| UC-02 | Chụp ảnh tư thế | | x | | | |
| UC-03 | Phân tích video kỹ thuật | | x | | | |
| UC-04 | Nhật ký tập câu nói | | x | | | |
| UC-05 | Theo dõi tiến độ & Cảnh báo | | x | | | |
| UC-06 | Duyệt góp ý AI (PT) | | | x | | |
| UC-07 | Gắn nhãn đo độ chính xác | | | x | | |
| UC-08 | Dashboard báo cáo % chính xác | | | x | | |
| UC-09 | Phân công PT cho hội viên | | | | x | |
| UC-10 | Khóa / Mở tài khoản | | | | x | |
| UC-11 | Sinh cảnh báo tự động | | | | | x |

#### 2.5.2 Phân quyền dữ liệu
- **Member:** Chỉ được CRUD dữ liệu cá nhân (`member_profiles`, `workout_sessions`, `video_analyses` của chính mình).
- **Trainer:** Chỉ được xem và duyệt dữ liệu của các hội viên có `trainer_id` trỏ đến `user_id` của mình. Riêng `weight_kg` và `body_fat_pct` bảo mật theo `NFR-S04`.
- **Admin:** Toàn quyền quản lý hệ thống, phân công PT, khóa tài khoản.

### 2.6 Site Map (Route dự kiến)
- **Công khai:** `/` (Trang chủ), `/login` (Đăng nhập), `/register` (Đăng ký).
- **Hội viên (Member):** `/app/profile` (Hồ sơ), `/app/posture` (Đánh giá tư thế), `/app/video` (Phân tích video), `/app/logs` (Nhật ký), `/app/progress` (Tiến độ), `/app/alerts` (Cảnh báo).
- **Huấn luyện viên (Trainer):** `/pt/members` (DS hội viên), `/pt/reviews` (Duyệt bài tập), `/pt/labels` (Gắn nhãn độ chính xác).
- **Quản trị (Admin):** `/admin/users` (Quản lý tài khoản), `/admin/assignments` (Phân công PT).

### 2.7 Quy tắc nghiệp vụ (Business Rules)
| Mã BR | Quy tắc nghiệp vụ | Áp dụng UC |
| :---: | :--- | :--- |
| `BR-01` | Chỉ hỗ trợ 3 bài tập chính: Squat, Bench Press, Deadlift. | UC-03, 06, 07 |
| `BR-02` | MediaPipe chạy client-side, server tuyệt đối không nhận video, chỉ nhận keypoints JSON. | UC-02, 03 |
| `BR-03` | Ẩn danh PII trước khi gửi dữ liệu sang LLM API. | UC-04 |
| `BR-04` | Kết quả AI phải qua PT duyệt (`APPROVED`/`REVISED`). Nếu hội viên không có PT (`trainer_id IS NULL`), hệ thống tự động gán `AUTO_APPROVED`. | UC-03, 04, 06 |
| `BR-05` | Cảnh báo tự động: Bỏ buổi tập ≥ 7 ngày hoặc tăng tải trọng tạ > 10%/tuần. | UC-05, 11 |
| `BR-06` | Công thức tính 1RM: $\text{1RM} = \text{weight} \times (1 + \frac{\text{reps}}{30})$. | UC-05 |
| `BR-07` | Đăng ký tài khoản mới mặc định có role `MEMBER` và trạng thái `ACTIVE`. | UC-01 |
| `BR-08` | Retry parse JSON tối đa 2 lần khi gọi LLM; nếu vẫn lỗi, chuyển trạng thái `PARSE_FAILED` để member tự sửa thủ công. | UC-04 |
| `BR-09` | Chỉ số RPE (Rate of Perceived Exertion) nhận giá trị nguyên từ 1 đến 10. | UC-04 |
| `BR-10` | Mọi mốc thời gian ghi nhận theo múi giờ `UTC+7`. | Toàn hệ thống |

### 2.8 Yêu cầu phi chức năng (NFR)
- **NFR-P01 (Hiệu năng API):** Các API CRUD phản hồi dưới 500ms ở điều kiện tải bình thường.
- **NFR-P02 (Hiệu năng Client):** Quá trình chạy MediaPipe trích xuất keypoints phụ thuộc cấu hình phần cứng thiết bị client (khuyến nghị trình duyệt Chrome/Edge trên PC/Mobile đời mới).
- **NFR-S01 (Bảo mật mật khẩu):** Mật khẩu mã hóa bằng BCrypt; JWT có thời hạn và lưu biến môi trường.
- **NFR-S02 (Bảo mật LLM):** Không truyền PII sang LLM bên ngoài.
- **NFR-S03 (Toàn vẹn CSDL):** Thao tác ghi dữ liệu thực hiện trong `@Transactional`.
- **NFR-S04 (Bảo mật dữ liệu cá nhân):** Chỉ số cân nặng (`weight_kg`) và tỷ lệ mỡ (`body_fat_pct`) chỉ chủ tài khoản, PT phụ trách và Admin mới có quyền xem.
- **NFR-S05 (Không lưu video):** Server không lưu trữ file video gốc của người dùng sau khi đã trích xuất xong keypoints.
- **NFR-R01 (Độ tin cậy):** Hệ thống có cơ chế Fallback/Retry khi LLM timeout hoặc trả sai JSON Schema.
- **NFR-U01 (Trải nghiệm):** Giao diện responsive trên mobile/desktop, trực quan, hỗ trợ tiếng Việt.
- **NFR-M01 (Bảo trì):** Đóng gói bằng Docker Compose, phân tầng kiến trúc rõ ràng (Controller -> Service -> Repository).

---

## 3. Yêu cầu chức năng chi tiết (Use Case Specs)

### 3.1 UC-01: Xác thực người dùng (Auth)
- **3.1.1 Đặc tả:**
  - **Mã UC:** `UC-01` | **Mô tả:** Đăng ký tài khoản mới và đăng nhập hệ thống qua JWT.
  - **Tác nhân:** Khách, Member, Trainer, Admin.
  - **Ưu tiên:** Bắt buộc (High).
  - **Trigger:** Người dùng bấm nút "Đăng nhập" hoặc "Đăng ký".
  - **Pre-condition:** Chưa đăng nhập.
  - **Post-condition:** Nhận được JWT `accessToken`, điều hướng vào dashboard tương ứng vai trò.
  - **Luồng cơ bản:**
    1. Người dùng nhập thông tin (email, password, full_name).
    2. Hệ thống kiểm tra hợp lệ, mã hóa password bằng BCrypt, tạo bản ghi `users` với role `MEMBER` (BR-07) và trả về thông báo thành công.
    3. Người dùng đăng nhập bằng email và password.
    4. Hệ thống xác thực thành công, sinh JWT trả về client.
  - **Luồng thay thế:** Đăng nhập sai mật khẩu → trả lỗi.
  - **Luồng ngoại lệ:** Tài khoản bị khóa (`status = LOCKED`) → từ chối đăng nhập, thông báo `MSG-04`.
  - **Business Rules:** `BR-07`, `BR-10`.
  - **NFR:** `NFR-P01`, `NFR-S01`.
- **3.1.2 Sơ đồ luồng:** (Client ──▶ Spring Security Filter ──▶ AuthController ──▶ Database)
- **3.1.3 Giao diện:** Màn hình `/login` và `/register` dạng form tối giản, hiện đại.
- **3.1.4 Bảng trường dữ liệu:**
| Tên VN | Tên EN | Loại | Bắt buộc | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| Email | email | VARCHAR | Có | Định dạng email chuẩn |
| Mật khẩu | password | VARCHAR | Có | Tối thiểu 6 ký tự |
| Họ tên | full_name | VARCHAR | Có | Tên hiển thị người dùng |

---

### 3.2 UC-02: Chụp ảnh tư thế (Posture Analysis)
- **3.2.1 Đặc tả:**
  - **Mã UC:** `UC-02` | **Mô tả:** Hội viên upload ảnh tư thế để AI đánh giá tỷ lệ cơ thể và tư thế.
  - **Tác nhân:** Member.
  - **Ưu tiên:** Nên có (Medium).
  - **Trigger:** Hội viên chọn chức năng "Đánh giá tư thế".
  - **Pre-condition:** Đã đăng nhập vai trò MEMBER.
  - **Post-condition:** Lưu bản ghi vào `posture_analyses`.
  - **Luồng cơ bản:**
    1. Member chọn góc chụp (FRONT/SIDE) và upload ảnh.
    2. Client chạy MediaPipe trích xuất keypoints và tính tỷ lệ (`ratios_json`).
    3. Server nhận dữ liệu, gọi LLM phân tích đặc điểm cấu trúc và lưu vào `posture_analyses`.
  - **Luồng ngoại lệ:** Ảnh không rõ người → Báo lỗi `MSG-02`.
  - **Business Rules:** `BR-02`.
  - **NFR:** `NFR-P02`, `NFR-S02`.
- **3.2.2 Sơ đồ luồng:** (Upload ảnh ──▶ MediaPipe Client ──▶ Server ──▶ LLM ──▶ Lưu DB)
- **3.2.3 Giao diện:** Màn hình `/app/posture` với khu vực thả ảnh và hiển thị kết quả phân tích tỷ lệ.
- **3.2.4 Bảng trường dữ liệu:**
| Tên VN | Tên EN | Loại | Bắt buộc | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| Góc nhìn | view_type | ENUM | Có | FRONT hoặc SIDE |
| Dữ liệu khớp | keypoints_json | JSON | Có | Tọa độ keypoints từ MediaPipe |
| Phản hồi AI | ai_feedback | TEXT | Có | Nhận xét cấu trúc cơ thể |

---

### 3.3 UC-03: Phân tích kỹ thuật video (Video Analysis)
- **3.3.1 Đặc tả:**
  - **Mã UC:** `UC-03` | **Mô tả:** Hội viên upload video bài tập để phân tích kỹ thuật thông qua keypoints (BR-02).
  - **Tác nhân:** Member.
  - **Ưu tiên:** Bắt buộc (High).
  - **Trigger:** Member chọn bài tập (Squat/Bench/Deadlift) và chọn video.
  - **Pre-condition:** Đã đăng nhập, video có góc quay cố định.
  - **Post-condition:** Lưu kết quả vào `video_analyses` và `rep_results`, chờ PT duyệt hoặc tự động duyệt.
  - **Luồng cơ bản:**
    1. Member chọn bài tập và video.
    2. Client chạy MediaPipe trên trình duyệt, trích xuất chuỗi keypoints JSON từng khung hình (không gửi video lên server - NFR-S05).
    3. Client gửi `keypoints_json` lên server.
    4. Server tính toán toán học các lỗi (độ sâu, gối valgus, lưng gù), sau đó gọi LLM diễn đạt lại kết quả thành lời khuyên tự nhiên.
    5. Hệ thống kiểm tra hội viên có PT hay không để chuyển trạng thái `PENDING_REVIEW` hoặc `AUTO_APPROVED` (BR-04).
  - **Luồng ngoại lệ:** MediaPipe không phát hiện người trong video → Trả lỗi `MSG-02`.
  - **Business Rules:** `BR-01`, `BR-02`, `BR-04`, `BR-10`.
  - **NFR:** `NFR-P02`, `NFR-S05`.
- **3.3.2 Sơ đồ luồng:** (Xem mục 2.3.a)
- **3.3.3 Giao diện:** Màn hình `/app/video` với CameraGuide, vùng upload video và bảng hiển thị lỗi theo từng rep.
- **3.3.4 Bảng trường dữ liệu:**
| Tên VN | Tên EN | Loại | Bắt buộc | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| Bài tập | exercise | ENUM | Có | SQUAT, BENCH_PRESS, DEADLIFT |
| Khung hình | frame_count | INT | Có | Tổng số khung hình xử lý |
| Số lần lặp | rep_count | INT | Có | Số rep đếm được |

---

### 3.4 UC-04: Ghi nhật ký tập bằng câu nói tự nhiên (Workout Log)
- **3.4.1 Đặc tả:**
  - **Mã UC:** `UC-04` | **Mô tả:** Ghi nhật ký tập bằng giọng nói/văn bản tự nhiên, AI parse thành dữ liệu có cấu trúc.
  - **Tác nhân:** Member.
  - **Ưu tiên:** Bắt buộc (High).
  - **Trigger:** Member nhập chuỗi mô tả buổi tập.
  - **Pre-condition:** Đã đăng nhập.
  - **Post-condition:** Lưu bản ghi vào `workout_sessions` và `workout_sets`.
  - **Luồng cơ bản:**
    1. Member nhập text tự nhiên (ví dụ: *"Hôm nay squat 80kg 5 rep 3 set rpe 8"*).
    2. Server chạy `PiiMaskingService` ẩn danh PII (BR-03).
    3. Gửi sang LLM parse thành JSON cấu trúc set/rep.
    4. Validate qua Jackson; nếu hợp lệ, lưu vào CSDL ở trạng thái chờ duyệt hoặc auto-approve (BR-04).
  - **Luồng ngoại lệ:** Quá 2 lần retry LLM vẫn sai JSON Schema → Trạng thái `PARSE_FAILED`, báo lỗi `MSG-05`, member tự nhập thủ công.
  - **Business Rules:** `BR-03`, `BR-04`, `BR-08`, `BR-09`, `BR-10`.
  - **NFR:** `NFR-S02`, `NFR-R01`.
- **3.4.2 Sơ đồ luồng:** (Xem mục 2.3.b)
- **3.4.3 Giao diện:** Màn hình `/app/logs` với ô `SpeechLogInput` lớn và bảng preview set/rep.
- **3.4.4 Bảng trường dữ liệu:**
| Tên VN | Tên EN | Loại | Bắt buộc | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| Văn bản gốc | raw_text | TEXT | Có | Câu nói tự nhiên của hội viên |
| JSON đã parse | parsed_json | JSON | Có | Dữ liệu cấu trúc buổi tập |
| Mức độ gắng sức | rpe | INT | Có | Giá trị từ 1 đến 10 (BR-09) |

---

### 3.5 UC-05: Theo dõi tiến độ & Cảnh báo (Progress & Alerts)
- **3.5.1 Đặc tả:**
  - **Mã UC:** `UC-05` | **Mô tả:** Hội viên xem biểu đồ tiến độ 1RM và nhận cảnh báo tự động.
  - **Tác nhân:** Member.
  - **Ưu tiên:** Bắt buộc (High).
  - **Trigger:** Member truy cập trang "Tiến độ".
  - **Pre-condition:** Đã có lịch sử tập luyện.
  - **Post-condition:** Hiển thị biểu đồ `ProgressChart` và danh sách cảnh báo.
  - **Luồng cơ bản:**
    1. Hệ thống tính toán chỉ số 1RM từ `workout_sets` theo công thức Epley ($\text{1RM} = \text{weight} \times (1 + \frac{\text{reps}}{30})$ - BR-06).
    2. Hiển thị biểu đồ tiến độ và các cảnh báo chưa đọc từ bảng `progress_alerts`.
  - **Business Rules:** `BR-05`, `BR-06`.
  - **NFR:** `NFR-P01`.
- **3.5.2 Sơ đồ luồng:** (API Request ──▶ Service tính 1RM ──▶ Trả JSON cho Client render Recharts)
- **3.5.3 Giao diện:** Màn hình `/app/progress` tích hợp `ProgressChart` và `AlertBadge`.
- **3.5.4 Bảng trường dữ liệu:**
| Tên VN | Tên EN | Loại | Bắt buộc | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| Chỉ số 1RM | one_rm | DECIMAL | Có | Sức mạnh ước tính tối đa |
| Nội dung cảnh báo | message | TEXT | Có | Thông báo chững tạ / bỏ tập |

---

### 3.6 UC-06: Duyệt góp ý AI (Trainer Review)
- **3.6.1 Đặc tả:**
  - **Mã UC:** `UC-06` | **Mô tả:** PT xem danh sách phân tích video/nhật ký chờ duyệt của học viên phụ trách, tiến hành duyệt nguyên văn hoặc chỉnh sửa.
  - **Tác nhân:** Trainer.
  - **Ưu tiên:** Bắt buộc (High).
  - **Trigger:** Trainer vào màn hình "Duyệt bài tập".
  - **Pre-condition:** Đã đăng nhập vai trò TRAINER, có hội viên được phân công (`trainer_id`).
  - **Post-condition:** Cập nhật trạng thái thành `APPROVED` hoặc `REVISED`.
  - **Luồng cơ bản:**
    1. PT chọn bài phân tích đang ở trạng thái `PENDING_REVIEW`.
    2. PT xem lại `SkeletonReplay` (dựng từ keypoints) và nhận xét của AI.
    3. PT bấm "Duyệt" (chuyển `APPROVED`) hoặc "Sửa đổi" (chỉnh text nhận xét, chuyển `REVISED`).
  - **Business Rules:** `BR-04`.
  - **NFR:** `NFR-P01`, `NFR-S04`.
- **3.6.2 Sơ đồ luồng:** (Trainer chọn bài ──▶ Xem Skeleton Replay ──▶ Gửi quyết định ──▶ Cập nhật DB)
- **3.6.3 Giao diện:** Màn hình `/pt/reviews` với danh sách chờ và `ReviewCard`.
- **3.6.4 Bảng trường dữ liệu:**
| Tên VN | Tên EN | Loại | Bắt buộc | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| Trạng thái duyệt | status | ENUM | Có | APPROVED, REVISED, REJECTED |
| Góp ý của PT | final_feedback | TEXT | Không | Nội dung chỉnh sửa từ PT |

---

### 3.7 UC-07: Gắn nhãn đo độ chính xác (Accuracy Labeling)
- **3.7.1 Đặc tả:**
  - **Mã UC:** `UC-07` | **Mô tả:** PT gắn nhãn lỗi thực tế trên từng rep của video để làm dữ liệu chuẩn đo độ chính xác của AI.
  - **Tác nhân:** Trainer.
  - **Ưu tiên:** Nên có (Medium).
  - **Trigger:** PT chọn tính năng "Gắn nhãn độ chính xác".
  - **Pre-condition:** Bài phân tích đã có kết quả từ AI.
  - **Post-condition:** Lưu bản ghi vào bảng `video_labels`.
  - **Luồng cơ bản:**
    1. PT xem `SkeletonReplay` theo từng rep.
    2. PT đánh dấu thực tế rep này có lỗi hay không (`error_type`, `is_error`).
    3. Hệ thống lưu vào `video_labels` để so sánh với `ai_flagged`.
  - **Business Rules:** `BR-01`, `BR-04`.
- **3.7.2 Sơ đồ luồng:** (PT đánh dấu lỗi rep ──▶ Lưu `video_labels`)
- **3.7.3 Giao diện:** Màn hình `/pt/labels` với trình phát skeleton và bảng check lỗi từng rep.
- **3.7.4 Bảng trường dữ liệu:**
| Tên VN | Tên EN | Loại | Bắt buộc | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| Loại lỗi chuẩn | error_type | ENUM | Có | SHALLOW_DEPTH, KNEE_VALGUS, v.v. |
| Thực tế là lỗi | is_error | BOOLEAN | Có | True/False theo nhận định PT |

---

### 3.8 UC-08: Dashboard & Báo cáo độ chính xác
- **3.8.1 Đặc tả:**
  - **Mã UC:** `UC-08` | **Mô tả:** Hiển thị thống kê tổng quan độ chính xác của AI so với nhãn chuẩn của PT (ví dụ: *"Phát hiện gối đổ đúng 82%"*).
  - **Tác nhân:** Trainer.
  - **Ưu tiên:** Nên có (Medium).
  - **Trigger:** PT truy cập dashboard thống kê.
  - **Pre-condition:** Đã có dữ liệu `video_labels` và `rep_results`.
  - **Post-condition:** Hiển thị biểu đồ tỷ lệ chính xác.
- **3.8.2 Sơ đồ luồng:** (Query CSDL so sánh `ai_flagged` và `video_labels` ──▶ Trả tỷ lệ %)
- **3.8.3 Giao diện:** Giao diện `/pt/dashboard` với các thẻ thống kê phần trăm chính xác.
- **3.8.4 Bảng trường dữ liệu:**
| Tên VN | Tên EN | Loại | Bắt buộc | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| Tỷ lệ chính xác | accuracy_pct | DECIMAL | Có | Phần trăm AI đoán đúng |

---

### 3.9 UC-09: Phân công PT cho hội viên
- **3.9.1 Đặc tả:**
  - **Mã UC:** `UC-09` | **Mô tả:** Quản trị viên thực hiện gán `trainer_id` cho hồ sơ hội viên để phân quyền quản lý.
  - **Tác nhân:** Admin.
  - **Ưu tiên:** Bắt buộc (High).
  - **Trigger:** Admin vào trang quản lý phân công.
  - **Pre-condition:** Đã đăng nhập tài khoản ADMIN.
  - **Post-condition:** Cập nhật cột `trainer_id` trong `member_profiles`.
  - **Business Rules:** Đảm bảo chỉ ADMIN mới có quyền phân công để tránh leo thang đặc quyền (Privilege Escalation).
- **3.9.2 Sơ đồ luồng:** (Admin chọn Trainer + Member ──▶ API cập nhật `trainer_id`)
- **3.9.3 Giao diện:** Màn hình `/admin/assignments` với danh sách dropdown chọn PT cho từng hội viên.
- **3.9.4 Bảng trường dữ liệu:**
| Tên VN | Tên EN | Loại | Bắt buộc | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| Mã hội viên | member_id | BIGINT | Có | Khóa ngoại tới user hội viên |
| Mã huấn luyện viên | trainer_id | BIGINT | Có | Khóa ngoại tới user PT |

---

### 3.10 UC-10: Khóa / Mở tài khoản người dùng
- **3.10.1 Đặc tả:**
  - **Mã UC:** `UC-10` | **Mô tả:** Quản trị viên khóa hoặc mở khóa tài khoản người dùng trong hệ thống.
  - **Tác nhân:** Admin.
  - **Ưu tiên:** Bắt buộc (High).
  - **Trigger:** Admin bấm nút khóa/mở tài khoản trên danh sách users.
  - **Pre-condition:** Đã đăng nhập tài khoản ADMIN.
  - **Post-condition:** Cập nhật `status` (`ACTIVE` ⇄ `LOCKED`) trong bảng `users`.
- **3.10.2 Sơ đồ luồng:** (Admin chọn user ──▶ PATCH `/admin/users/{id}/status` ──▶ Cập nhật DB)
- **3.10.3 Giao diện:** Màn hình `/admin/users` với bảng danh sách và nút action khóa/mở.
- **3.10.4 Bảng trường dữ liệu:**
| Tên VN | Tên EN | Loại | Bắt buộc | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| Trạng thái tài khoản | status | ENUM | Có | ACTIVE hoặc LOCKED |

---

### 3.11 UC-11: Sinh cảnh báo tự động (Scheduler)
- **3.11.1 Đặc tả:**
  - **Mã UC:** `UC-11` | **Mô tả:** Tác vụ chạy ngầm định kỳ hàng ngày kiểm tra điều kiện bỏ tập hoặc tăng tạ bất thường để sinh bản ghi `progress_alerts`.
  - **Tác nhân:** Scheduler (Hệ thống tự động).
  - **Ưu tiên:** Bắt buộc (High).
  - **Trigger:** Cron job chạy lúc 00:00 hàng ngày.
  - **Pre-condition:** Hệ thống backend đang chạy.
  - **Post-condition:** Sinh bản ghi trong bảng `progress_alerts`.
  - **Business Rules:** `BR-05`.
- **3.11.2 Sơ đồ luồng:** (Cron Trigger ──▶ Spring Scheduled Task ──▶ Quét DB sinh Alert)
- **3.11.3 Giao diện:** Không có giao diện trực tiếp (chạy ngầm), kết quả hiển thị qua chuông thông báo trên giao diện Member (UC-05).
- **3.11.4 Bảng trường dữ liệu:**
| Tên VN | Tên EN | Loại | Bắt buộc | Mô tả |
| :--- | :--- | :--- | :---: | :--- |
| Loại cảnh báo | type | ENUM | Có | MISSED_SESSION, FAST_LOAD_INCREASE, PLATEAU |
| Đã đọc | is_read | BOOLEAN | Có | True/False |

---

## 4. Component & Thông báo

### 4.1 Bảng mã thông báo hệ thống (MSG)
| Mã MSG | Loại | Nội dung thông báo | Ngữ cảnh hiển thị |
| :---: | :--- | :--- | :--- |
| `MSG-01` | Success | Đã lưu dữ liệu thành công! | Sau khi tạo/sửa hồ sơ hoặc lưu log. |
| `MSG-02` | Error | Không thể nhận diện động tác từ video/ảnh, vui lòng kiểm tra lại góc quay. | MediaPipe không tìm thấy keypoints khung xương. |
| `MSG-03` | Warning | Cảnh báo: Bạn đã không tập luyện hoặc ghi log trong vòng 7 ngày qua. | Sinh từ Scheduler (UC-11) hiển thị cho Member. |
| `MSG-04` | Error | Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên. | Đăng nhập thất bại do `status = LOCKED`. |
| `MSG-05` | Error | AI không thể phân tích câu lệnh sau 2 lần thử. Vui lòng tự nhập nhật ký thủ công. | Lỗi parse LLM vượt quá số lần retry (UC-04). |
| `MSG-06` | Success | Đã gửi kết quả cho PT duyệt thành công. | Sau khi submit video phân tích (UC-03). |
| `MSG-07` | Success | Đã cập nhật trạng thái duyệt bài tập. | Sau khi Trainer bấm duyệt/sửa (UC-06). |

### 4.2 Shared Components (Mô tả giao diện chung)
- **`Header`**: Thanh điều hướng trên cùng, hiển thị logo, menu điều hướng theo role và chuông thông báo (`AlertBadge`).
- **`CameraGuide`**: Khung overlay hướng dẫn người dùng căn chỉnh góc quay camera trước khi ghi hình bài tập.
- **`PoseOverlay`**: Component canvas vẽ khung xương (skeleton) khớp nối MediaPipe chồng lên video/ảnh thực tế.
- **`SkeletonReplay`**: Trình phát lại khung xương 2D giúp PT kiểm tra lại động tác của hội viên mà không cần lưu video gốc.
- **`ReviewCard`**: Thẻ giao diện dùng cho PT xem xét, sửa nhận xét và bấm nút Duyệt/Từ chối.
- **`SpeechLogInput`**: Ô nhập liệu văn bản/giọng nói để ghi nhật ký tập luyện tự nhiên.
- **`ProgressChart`**: Biểu đồ Recharts hiển thị sự tiến bộ của chỉ số 1RM theo thời gian.
- **`AlertBadge`**: Biểu tượng chuông thông báo kèm số lượng cảnh báo chưa đọc.
- **`Toast`**: Thông báo dạng popup ngắn gọn ở góc màn hình khi có hành động thành công/lỗi.
- **`Modal`**: Hộp thoại popup xác nhận hành động (ví dụ: khóa tài khoản, từ chối bài tập).

---

## 5. Kế hoạch Sprint (4 tuần) và Truy vết Issue

| Sprint / Tuần | Use Case liên quan | Công việc kỹ thuật (Task) | Phân công | Trạng thái |
| :--- | :--- | :--- | :--- | :--- |
| **Tuần 1** | UC-01, UC-09, UC-10 | Khởi tạo repo, cấu hình Spring Boot 3, Flyway, cấu hình CSDL MySQL 11 bảng, dựng API Auth & Quản trị tài khoản, phân quyền RBAC. | Nguyễn Thế Kiên (BA/Dev) | Đã hoàn thành |
| **Tuần 2** | UC-02, UC-03, UC-04 | Tích hợp MediaPipe Pose phía Frontend (React), xây dựng API nhận keypoints JSON, tích hợp LLM parse nhật ký tự nhiên và ẩn danh PII. | Nguyễn Thế Kiên (BA/Dev) | Đang thực hiện |
| **Tuần 3** | UC-05, UC-06, UC-07, UC-08 | Xây dựng giao diện `SkeletonReplay`, `ReviewCard`, các tính năng PT review, gắn nhãn độ chính xác, biểu đồ 1RM và Scheduler sinh cảnh báo. | Nguyễn Thế Kiên (BA/Dev) | Chưa bắt đầu |
| **Tuần 4** | Toàn hệ thống | Kiểm thử toàn diện (UAT), fix bug, cấu hình Docker Compose, Nginx, Cloudflare Tunnel deploy lên VPS 2GB RAM và hoàn thiện báo cáo đồ án. | Nguyễn Thế Kiên (BA/Dev) | Chưa bắt đầu |

---

## 6. Vấn đề mở & Quyết định thiết kế (Open Issues)
1. **Lưu trữ video:** Do hạn chế dung lượng server và vấn đề riêng tư (NFR-S05), hệ thống **không lưu trữ video gốc** trên server. Quá trình xử lý diễn ra hoàn toàn trên client (MediaPipe), server chỉ lưu `keypoints_json`. PT sẽ review dựa trên `SkeletonReplay` dựng lại từ keypoints. *(Đã xác nhận).*
2. **Hội viên chưa có PT:** Khi hội viên chưa được Admin gán PT (`trainer_id IS NULL`), hệ thống tự động gán trạng thái `AUTO_APPROVED` cho video và nhật ký tập, giúp hội viên không bị gián đoạn trải nghiệm. *(Đã xác nhận).*
3. **Đo độ chính xác khi không có video gốc:** Việc PT gắn nhãn độ chính xác (`video_labels`) dựa trên `SkeletonReplay` thay vì video thật có thể có sai số nhỏ do độ mượt của khung xương, nhưng đáp ứng hoàn hảo tiêu chí bảo mật và dung lượng cho đồ án.
