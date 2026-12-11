# Tài liệu Đặc tả Yêu cầu Phần mềm (SRS)
## Hệ thống Trợ lý Phân tích Kỹ thuật Tập Gym — GymAI

- **Mã tài liệu:** `GymAI_SRS`
- **Phiên bản:** 2.1
- **Ngày lập:** 11/12/2026
- **Giảng viên hướng dẫn:** Ngọ Văn Quý
- **Trạng thái:** DRAFT
- **Mã nguồn:** [https://github.com/NgTheKien/Project_GymAI](https://github.com/NgTheKien/Project_GymAI)

### Lịch sử phiên bản
| Phiên bản | Ngày | Người thực hiện | Mô tả |
| :--- | :--- | :--- | :--- |
| 1.0 | 09/12/2026 | Nguyễn Thế Kiên | Khởi tạo khung tài liệu cơ bản v1.0 |
| 2.0 | 10/12/2026 | Nguyễn Thế Kiên | Tái cấu trúc toàn diện theo template PhimBooking: khôi phục bảng yêu cầu v1.0, bổ sung API design, kiến trúc 3 tầng, tách state diagram, chuẩn hóa 11 bảng CSDL và phân quyền RBAC chi tiết. |
| 2.1 | 11/12/2026 | Nguyễn Thế Kiên | Chuẩn hóa bảng yêu cầu theo v1.0, Evaluation Set, sửa UC-02/04/07/08, Shared Components; chốt Gemini API + Gradle, bổ sung 3 điểm API còn khuyết và điều chỉnh lộ trình 8 tuần (1,5–2 tháng). |

---

## 1. Giới thiệu

### 1.1 Mục đích
Tài liệu này đặc tả chi tiết các yêu cầu chức năng (FR), yêu cầu phi chức năng (NFR), mô hình dữ liệu (ERD), thiết kế API, kiến trúc hệ thống và quy trình triển khai cho **GymAI** — Nền tảng trợ lý AI hỗ trợ phân tích kỹ thuật tập gym (MediaPipe Pose client-side + LLM giải thích), ghi nhật ký tập luyện tự nhiên, theo dõi tiến độ và vòng duyệt chuyên môn của Huấn luyện viên (PT).

Tài liệu là căn cứ kỹ thuật chính thức cho công tác phát triển, kiểm thử, tích hợp CI/CD và nghiệm thu đồ án.

### 1.2 Phạm vi hệ thống
- **In-scope (Trong phạm vi):**
  - Quản lý tài khoản, hồ sơ và phân quyền RBAC 3 vai trò chính (`MEMBER`, `TRAINER`, `ADMIN`).
  - Đánh giá tư thế qua ảnh chụp cố định (`FRONT`/`SIDE`) bằng trích xuất keypoints client-side.
  - Phân tích kỹ thuật video 3 bài tập cơ bản (`SQUAT`, `BENCH_PRESS`, `DEADLIFT`) qua keypoints client-side, Server tính toán chỉ số hình học và LLM diễn đạt góp ý.
  - Ghi nhật ký tập bằng ngôn ngữ tự nhiên (text/speech-to-text), xử lý ẩn danh PII trước khi gửi LLM parse thành JSON cấu trúc.
  - Vòng duyệt và phản hồi của PT (`PENDING_REVIEW` ──▶ `APPROVED`/`REVISED`/`REJECTED`), cơ chế tự động duyệt (`AUTO_APPROVED`) khi hội viên chưa có PT.
  - Tính năng tạo Evaluation Set & Gắn nhãn lỗi chuẩn từ PT (`video_labels`) để đánh giá Precision/Recall của AI.
  - Dashboard tiến độ (1RM Epley formula, RPE 1-10) và tác vụ ngầm (Scheduler) cảnh báo chững tạ (plateau ≥ 3 tuần), tăng tải quá nhanh (>10%/tuần) hoặc bỏ tập (≥ 7 ngày).
  - Dashboard Quản trị dành cho Admin (Quản lý người dùng, khóa/mở tài khoản, phân công PT, xem báo cáo độ chính xác AI).
- **Out-of-scope (Ngoài phạm vi) `[Thay đổi so với v1.0: Giới hạn rõ ràng scope cho đồ án]`:**
  - Phân tích video thời gian thực (Real-time streaming via WebSocket) hoặc xử lý video trực tiếp trên Server.
  - Chẩn đoán y khoa, tư vấn chấn thương hoặc lập thực đơn dinh dưỡng tự động.
  - Tích hợp cổng thanh toán trực tuyến thương mại (VNPay/ZaloPay).
  - Gửi email/SMS thật (môi trường Dev/Staging sử dụng Mock Logger).
  - Ứng dụng di động Native (chỉ tập trung Web App Responsive).

### 1.3 Tổng quan hệ thống
| Phân hệ | Công nghệ / Thành phần | Vai trò chi tiết |
| :--- | :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS | Giao diện Responsive UI, tích hợp `@mediapipe/pose` xử lý trích xuất keypoints trực tiếp trên trình duyệt client |
| **Backend** | Java 21, Spring Boot 3.3.x (Gradle, Spring Web, Security, Data JPA) | Xử lý Business Logic, Rule Engine tính toán metric hình học, quản lý phân quyền JWT, Scheduler |
| **AI Integration** | Gemini API via Spring `RestClient` | Module PiiMaskingService ẩn danh dữ liệu, parse NLP nhật ký tập (Structured Output JSON) và sinh phản hồi tự nhiên |
| **Database** | MySQL 8.0 (InnoDB, utf8mb4), Flyway Migration | Lưu trữ dữ liệu quan hệ 11 bảng, đảm bảo toàn vẹn dữ liệu qua Foreign Keys |
| **DevOps** | Docker Compose, Nginx Reverse Proxy, Cloudflare Tunnel | Đóng gói Container, định tuyến HTTPS, deploy VPS (2GB RAM, 1 CPU) |

### 1.4 Thuật ngữ và viết tắt
| Thuật ngữ | Định nghĩa / Giải thích |
| :--- | :--- |
| **RBAC** | Role-Based Access Control — Mô hình kiểm soát truy cập dựa trên vai trò |
| **JWT** | JSON Web Token — Token xác thực không lưu trạng thái (Stateless Authentication) |
| **PII** | Personally Identifiable Information — Thông tin định danh cá nhân (Tên, Email, SĐT) |
| **Keypoint** | Tọa độ khớp xương 2D/3D $(x, y, z, \text{visibility})$ từ MediaPipe Pose |
| **Rep** | Repetition — Một lần thực hiện hoàn chỉnh động tác tập luyện |
| **1RM** | One Rep Max — Mức tạ tối đa nâng được 1 rep (Tính theo Epley: $\text{1RM} = \text{weight} \times (1 + \frac{\text{reps}}{30})$) |
| **RPE** | Rate of Perceived Exertion — Thang điểm cảm nhận sức lực (1–10) |
| **ERD** | Entity Relationship Diagram — Sơ đồ quan hệ thực thể |
| **UC / FR / NFR** | Use Case / Functional Requirement / Non-Functional Requirement |

---

## 2. Yêu cầu tổng quan

### 2.1 Các bên liên quan & Stakeholders `[Bổ sung v1.0]`
| Stakeholder | Mô tả vai trò | Quyền hạn chính |
| :--- | :--- | :--- |
| **Guest (Khách)** | Người dùng vãng lai chưa xác thực | Đăng ký tài khoản, Đăng nhập hệ thống |
| **Member (Hội viên)** | Người tập gym trực tiếp sử dụng ứng dụng | Chụp ảnh tư thế, Phân tích video kỹ thuật, Ghi nhật ký tập, Xem tiến độ & Cảnh báo |
| **Trainer (PT)** | Huấn luyện viên phụ trách chuyên môn | Xem danh sách học viên, Duyệt/Sửa kết quả AI, Gắn nhãn lỗi chuẩn (`video_labels`) |
| **Admin (Quản trị)** | Quản trị viên hệ thống | Quản lý người dùng (Khóa/Mở), Phân công PT cho Member, Chọn video vào Evaluation Set, Xem Báo cáo độ chính xác AI |
| **Scheduler** | Tác nhân hệ thống tự động | Chạy Cron Job ngầm hàng ngày để quét dữ liệu tiến độ và sinh Cảnh báo |

### 2.2 Sơ đồ Quan hệ Thực thể (ERD) — 11 Bảng CSDL
`[Thay đổi so với v1.0: Mọi Foreign Key tham chiếu người dùng (member_id, trainer_id, reviewed_by, actor_id) trỏ trực tiếp đến users.id; bổ sung in_eval_set cho video_analyses và created_at cho video_labels]`

```mermaid
erDiagram
    users ||--o| member_profiles : "user_id (1-1)"
    users ||--o| trainer_profiles : "user_id (1-1)"
    users ||--o{ member_profiles : "trainer_id (1-N)"
    users ||--o{ video_analyses : "member_id (1-N)"
    users ||--o{ video_analyses : "reviewed_by (0-N)"
    users ||--o{ posture_analyses : "member_id (1-N)"
    users ||--o{ workout_sessions : "member_id (1-N)"
    users ||--o{ workout_sessions : "reviewed_by (0-N)"
    users ||--o{ progress_alerts : "member_id (1-N)"
    users ||--o{ video_labels : "trainer_id (1-N)"
    users ||--o{ audit_logs : "actor_id (1-N)"

    video_analyses ||--o{ rep_results : "video_analysis_id (1-N)"
    video_analyses ||--o{ video_labels : "video_analysis_id (1-N)"
    workout_sessions ||--o{ workout_sets : "session_id (1-N)"
```

#### Từ điển Dữ liệu Chi tiết (11 Bảng):
1. **`users`**: Quản lý tài khoản và phân quyền.
   - `id` (BIGINT PK AUTO_INCREMENT), `email` (VARCHAR(150) UNIQUE NOT NULL), `password_hash` (VARCHAR(255) NOT NULL), `full_name` (VARCHAR(120) NOT NULL), `role` (ENUM('MEMBER','TRAINER','ADMIN') NOT NULL), `status` (ENUM('ACTIVE','LOCKED') NOT NULL DEFAULT 'ACTIVE'), `created_at`, `updated_at` (TIMESTAMP).
2. **`member_profiles`**: Thông tin cá nhân & chỉ số cơ thể của Member. *(Khóa ngoại `user_id` và `trainer_id` trỏ trực tiếp đến `users.id`)*.
   - `user_id` (BIGINT PK/FK -> users.id), `height_cm` (INT), `weight_kg` (DECIMAL(5,2)), `body_fat_pct` (DECIMAL(4,2)), `gender` (ENUM('MALE','FEMALE','OTHER')), `birth_year` (INT), `trainer_id` (BIGINT FK -> users.id, NULLABLE).
3. **`trainer_profiles`**: Hồ sơ chuyên môn của PT. *(Khóa ngoại `user_id` trỏ trực tiếp đến `users.id`)*.
   - `user_id` (BIGINT PK/FK -> users.id), `specialty` (VARCHAR(100)), `bio` (TEXT).
4. **`posture_analyses`**: Phân tích tư thế từ ảnh tĩnh.
   - `id` (BIGINT PK AUTO_INCREMENT), `member_id` (BIGINT FK -> users.id), `view_type` (ENUM('FRONT','SIDE')), `keypoints_json` (JSON), `ratios_json` (JSON), `findings_json` (JSON), `ai_feedback` (TEXT), `created_at` (TIMESTAMP).
5. **`video_analyses`**: Kết quả phân tích video kỹ thuật.
   - `id` (BIGINT PK AUTO_INCREMENT), `member_id` (BIGINT FK -> users.id), `exercise` (ENUM('SQUAT','BENCH_PRESS','DEADLIFT')), `fps` (INT), `frame_count` (INT), `keypoints_json` (LONGTEXT/JSON), `rep_count` (INT), `ai_feedback` (TEXT), `final_feedback` (TEXT), `in_eval_set` (BOOLEAN DEFAULT FALSE — chỉ Admin bật), `status` (ENUM('PENDING_REVIEW','APPROVED','REVISED','REJECTED','AUTO_APPROVED')), `reviewed_by` (BIGINT FK -> users.id, NULLABLE), `reviewed_at` (TIMESTAMP), `created_at` (TIMESTAMP).
6. **`rep_results`**: Chi tiết lỗi kỹ thuật từng Rep.
   - `id` (BIGINT PK AUTO_INCREMENT), `video_analysis_id` (BIGINT FK -> video_analyses.id ON DELETE CASCADE), `rep_index` (INT), `depth_ok` (BOOLEAN), `knee_valgus` (BOOLEAN), `back_rounding` (BOOLEAN), `asymmetry` (BOOLEAN), `duration_ms` (INT), `is_slow` (BOOLEAN), `ai_flagged` (BOOLEAN — bằng OR của các lỗi, chỉ dùng để hiển thị, không dùng để tính độ chính xác).
7. **`workout_sessions`**: Nhật ký buổi tập dạng tự nhiên.
   - `id` (BIGINT PK AUTO_INCREMENT), `member_id` (BIGINT FK -> users.id), `session_date` (DATE), `raw_text` (TEXT), `parsed_json` (JSON), `parse_attempts` (INT DEFAULT 1), `status` (ENUM('PARSE_FAILED','PENDING_REVIEW','APPROVED','REVISED','REJECTED','AUTO_APPROVED')), `reviewed_by` (BIGINT FK -> users.id, NULLABLE), `reviewed_at` (TIMESTAMP), `created_at` (TIMESTAMP).
8. **`workout_sets`**: Tập hợp các set tập chi tiết trích xuất từ nhật ký.
   - `id` (BIGINT PK AUTO_INCREMENT), `session_id` (BIGINT FK -> workout_sessions.id ON DELETE CASCADE), `exercise` (VARCHAR(50)), `weight_kg` (DECIMAL(5,2)), `set_no` (INT), `reps` (INT), `rpe` (INT CHECK (rpe BETWEEN 1 AND 10)).
9. **`progress_alerts`**: Thông báo & Cảnh báo tiến độ tập luyện.
   - `id` (BIGINT PK AUTO_INCREMENT), `member_id` (BIGINT FK -> users.id), `type` (ENUM('MISSED_SESSION','FAST_LOAD_INCREASE','PLATEAU')), `message` (TEXT), `is_read` (BOOLEAN DEFAULT FALSE), `created_at` (TIMESTAMP).
10. **`video_labels`**: Nhãn lỗi chuẩn do PT đánh giá (Evaluation Set).
    - `id` (BIGINT PK AUTO_INCREMENT), `video_analysis_id` (BIGINT FK -> video_analyses.id), `trainer_id` (BIGINT FK -> users.id), `rep_index` (INT), `error_type` (ENUM('SHALLOW_DEPTH','KNEE_VALGUS','BACK_ROUNDING','ASYMMETRY')), `is_error` (BOOLEAN), `created_at` (TIMESTAMP DEFAULT CURRENT_TIMESTAMP), UNIQUE KEY `uk_video_trainer_rep_error` (`video_analysis_id`, `trainer_id`, `rep_index`, `error_type`).
11. **`audit_logs`**: Nhật ký vết hệ thống bảo mật.
    - `id` (BIGINT PK AUTO_INCREMENT), `actor_id` (BIGINT FK -> users.id), `action` (VARCHAR(100)), `entity` (VARCHAR(50)), `entity_id` (BIGINT), `created_at` (TIMESTAMP).

---

### 2.3 Sơ đồ luồng (Flowcharts) & Sơ đồ chuyển trạng thái (State Diagrams)

#### a. Luồng phân tích video kỹ thuật:
```mermaid
sequenceDiagram
    participant M as Member (Client)
    participant S as Server
    participant AI as LLM Gateway
    participant T as Trainer

    M->>M: Chọn video & trích xuất Keypoints JSON bằng MediaPipe
    M->>S: Gửi Keypoints JSON + Bài tập
    S->>S: Tính toán metric (độ sâu, gối đổ...)
    S->>AI: Gửi metrics đã tính (không chứa PII)
    AI-->>S: Trả về JSON diễn đạt lại góp ý
    alt Hội viên có PT (trainer_id != null)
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
    alt JSON hợp lệ (trong tối đa 2 lần retry)
        alt Có PT
            S->>S: Lưu PENDING_REVIEW -> PT duyệt
        else Không có PT
            S->>S: Lưu AUTO_APPROVED
        end
    else Thất bại sau 2 lần retry
        S->>S: Lưu PARSE_FAILED -> Member tự sửa thủ công trên UI
    end
```

#### c. Trạng thái Đánh giá Video (`video_analyses.status`):
```mermaid
stateDiagram-v2
    [*] --> PENDING_REVIEW : Member submit keypoints (Có PT)
    [*] --> AUTO_APPROVED : Member submit keypoints (Không có PT)
    PENDING_REVIEW --> APPROVED : PT duyệt giữ nguyên
    PENDING_REVIEW --> REVISED : PT chỉnh sửa nhận xét
    PENDING_REVIEW --> REJECTED : PT từ chối (Hội viên thấy lý do & có thể gửi lại)
```

#### d. Trạng thái Nhật ký Tập luyện (`workout_sessions.status`):
```mermaid
stateDiagram-v2
    [*] --> PARSE_FAILED : LLM parse lỗi quá 2 lần
    [*] --> PENDING_REVIEW : LLM parse thành công (Có PT)
    [*] --> AUTO_APPROVED : LLM parse thành công (Không có PT)
    PARSE_FAILED --> PENDING_REVIEW : Member sửa tay & Submit (Có PT, theo BR-04)
    PARSE_FAILED --> AUTO_APPROVED : Member sửa tay & Submit (Không có PT)
    PENDING_REVIEW --> APPROVED : PT duyệt
    PENDING_REVIEW --> REVISED : PT chỉnh sửa nhật ký
    PENDING_REVIEW --> REJECTED : PT từ chối
```

#### e. Trạng thái Tài khoản Người dùng (`users.status`):
```mermaid
stateDiagram-v2
    [*] --> ACTIVE : Admin khởi tạo / Người dùng đăng ký
    ACTIVE --> LOCKED : Admin khóa tài khoản (UC-10)
    LOCKED --> ACTIVE : Admin mở khóa tài khoản
```

---

### 2.4 Ma trận Phân quyền & Phân quyền Dữ liệu (RBAC)

#### 2.4.1 Ma trận Use Case × Role:
| Mã UC | Tên Use Case | Guest | Member | Trainer | Admin | Scheduler |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| `UC-01` | Xác thực & Phân quyền (Auth) | ✓ | ✓ | ✓ | ✓ | |
| `UC-02` | Phân tích tư thế từ ảnh | | ✓ | | | |
| `UC-03` | Phân tích Video kỹ thuật | | ✓ | | | |
| `UC-04` | Ghi nhật ký tập bằng NLP | | ✓ | | | |
| `UC-05` | Theo dõi tiến độ & Cảnh báo | | ✓ | | | |
| `UC-06` | PT Duyệt / Sửa nhận xét | | | ✓ | | |
| `UC-07` | PT Gắn nhãn lỗi chuẩn (Evaluation Set) | | | ✓ | | |
| `UC-08` | Dashboard & Báo cáo độ chính xác (Trainer: chỉ xem báo cáo; Admin: toàn quyền + chọn Evaluation Set) | | | ✓ | ✓ | |
| `UC-09` | Phân công PT cho Member | | | | ✓ | |
| `UC-10` | Khóa / Mở tài khoản người dùng | | | | ✓ | |
| `UC-11` | Tác vụ ngầm sinh Cảnh báo | | | | | ✓ |

#### 2.4.2 Quy tắc Phân quyền Dữ liệu (Data Isolation):
- **Member:** Chỉ truy vấn/thao tác trên các bản ghi có `member_id` trùng khớp với `user.id` của chính mình.
- **Trainer:** Chỉ truy vấn/thao tác dữ liệu của Member được gán qua `member_profiles.trainer_id = user.id`. Ngoại lệ: Trainer được phép xem và gắn nhãn mọi video có `in_eval_set = TRUE` dưới dạng **ẩn danh** (không hiển thị tên, cân nặng, % mỡ của hội viên), và xem báo cáo độ chính xác tổng hợp ẩn danh. Chỉ số cân nặng (`weight_kg`) và mỡ (`body_fat_pct`) của học viên mình bảo mật theo `NFR-S04`.
- **Admin:** Toàn quyền xem báo cáo tổng quan, quản lý danh sách tài khoản, chuyển video vào bộ đánh giá (`in_eval_set = TRUE`) và thực hiện phân công PT.

### 2.5 Site Map (Route dự kiến)
- **Công khai:** `/` (Trang chủ), `/login` (Đăng nhập), `/register` (Đăng ký).
- **Hội viên (Member):** `/app/profile` (Hồ sơ), `/app/posture` (Đánh giá tư thế), `/app/video` (Phân tích video), `/app/logs` (Nhật ký), `/app/progress` (Tiến độ), `/app/alerts` (Cảnh báo).
- **Huấn luyện viên (Trainer):** `/pt/members` (DS hội viên), `/pt/reviews` (Duyệt bài tập), `/pt/labels` (Gắn nhãn độ chính xác), `/pt/dashboard` (Báo cáo độ chính xác ẩn danh).
- **Quản trị (Admin):** `/admin/users` (Quản lý tài khoản), `/admin/assignments` (Phân công PT), `/admin/dashboard` (Dashboard & Báo cáo, chọn Evaluation Set).

---

### 2.6 Quy tắc Nghiệp vụ (Business Rules - BR)
- **`BR-01` (Bài tập hỗ trợ):** Hệ thống chỉ phân tích 3 bài tập cơ bản: `SQUAT`, `BENCH_PRESS`, `DEADLIFT`.
- **`BR-02` (Xử lý Video/Ảnh):** Client xử lý chọn video/ảnh và trích xuất Keypoints qua MediaPipe Pose tại trình duyệt. Server **tuyệt đối không nhận hoặc lưu trữ file video/ảnh gốc**.
- **`BR-03` (Bảo mật PII):** Mọi văn bản nhật ký hoặc dữ liệu gửi tới LLM API bên ngoài phải qua `PiiMaskingService` để che các thông tin nhạy cảm (Tên, Email, SĐT, Địa chỉ).
- **`BR-04` (Quy trình Duyệt PT):**
  - Nếu Member có PT (`trainer_id IS NOT NULL`), bản ghi lưu trạng thái `PENDING_REVIEW`.
  - Nếu Member chưa có PT (`trainer_id IS NULL`), bản ghi tự động nhận trạng thái `AUTO_APPROVED`.
- **`BR-05` (Quy tắc Cảnh báo Scheduler):**
  - **Bỏ tập (MISSED_SESSION):** Không có nhật ký tập luyện trong $\ge 7$ ngày liên tiếp.
  - **Tăng tải quá nhanh (FAST_LOAD_INCREASE):** Mức tạ bài tập chính tăng $> 10\%$ trong vòng 1 tuần.
  - **Chững tạ (PLATEAU):** Chỉ số 1RM của bài tập chính không tăng quá $1.5\%$ liên tục trong $\ge 3$ tuần.
- **`BR-06` (Công thức 1RM Epley):** Sức mạnh tối đa ước tính được tính theo công thức: $\text{1RM} = \text{weight} \times \left(1 + \frac{\text{reps}}{30}\right)$.
- **`BR-07` (Mặc định Tài khoản):** Tài khoản đăng ký mới mặc định nhận role `MEMBER` và trạng thái `ACTIVE`.
- **`BR-08` (Cơ chế Retry NLP):** Quá trình parse nhật ký qua LLM hỗ trợ tối đa 2 lần retry. Nếu thất bại, chuyển trạng thái `PARSE_FAILED` để người dùng chỉnh sửa thủ công.
- **`BR-09` (Thang điểm RPE):** Chỉ số RPE nhận giá trị nguyên trong khoảng $[1, 10]$.
- **`BR-10` (Múi giờ):** Toàn bộ dữ liệu ngày giờ lưu trữ và hiển thị theo chuẩn UTC+7.
- **`BR-11` (Bảo mật Mật khẩu):** Mật khẩu phải có độ dài tối thiểu 8 ký tự, bao gồm ít nhất một chữ cái viết hoa, một chữ cái viết thường và một chữ số.
- **`BR-12` (Tính toán Tiến độ & 1RM):** Chỉ các set tập thuộc các buổi tập ở trạng thái `APPROVED`, `REVISED`, hoặc `AUTO_APPROVED` mới được đưa vào tính toán chỉ số 1RM và quét cảnh báo tiến độ.
- **`BR-13` (Gắn nhãn Evaluation Set):** Chỉ Admin được đưa video vào Evaluation Set (`in_eval_set = TRUE`). Mỗi PT gắn nhãn độc lập trên từng rep của video trong Evaluation Set. Nhãn chuẩn (Ground Truth) được xác định bằng nguyên tắc **Đa số bầu chọn** (Majority Voting) của 2-3 PT. Trường hợp hòa nhãn thì rep đó được loại khỏi phép tính.
- **`BR-14` (Thuật toán Đo độ chính xác AI):** Việc so sánh độ chính xác AI được tính riêng biệt theo từng loại lỗi: `SHALLOW_DEPTH` ↔ `NOT depth_ok`, `KNEE_VALGUS` ↔ `knee_valgus`, `BACK_ROUNDING` ↔ `back_rounding`, `ASYMMETRY` ↔ `asymmetry`.

---

### 2.7 Yêu cầu Phi chức năng (NFRs)
- **`NFR-P01` (Thời gian phản hồi API):** 95% API request CRUD đạt phản hồi $< 500\text{ms}$ (Chỉ tiêu đề xuất 100 CCU cần được kiểm thử tải trong `QA-01`).
- **`NFR-P02` (Hiệu năng Phân tích Video):** Thời gian phân tích video kỹ thuật tại client đạt $\le 30\text{s}$ đối với đoạn video có độ dài $30\text{s}$.
- **`NFR-P03` (Tốc độ Trích xuất Keypoints):** Tốc độ trích xuất khung xương trên trình duyệt client đạt $\ge 15\text{ FPS}$ trên các thiết bị hỗ trợ WebGL/WebGPU.
- **`NFR-S01` (Bảo mật Mật khẩu & Token):** Mật khẩu mã hóa bằng BCrypt ($Cost = 10$). Auth Token dùng JWT HS256 với thời hạn 24 giờ và khóa bí mật (`JWT_SECRET`) có độ dài $\ge 32$ ký tự.
- **`NFR-S02` (Bảo mật LLM Gateway):** Không truyền dữ liệu định danh (PII) qua các dịch vụ LLM bên thứ ba.
- **`NFR-S03` (Toàn vẹn CSDL):** Tất cả tác vụ ghi liên quan đến nhiều bảng phải chạy dưới giao thức `@Transactional`.
- **`NFR-S04` (Quyền riêng tư Dữ liệu Nhạy cảm):** Chỉ số cân nặng và mỡ cơ thể chỉ chủ tài khoản, PT trực tiếp và Admin có quyền truy xuất.
- **`NFR-S05` (Không lưu Video trên Server):** Server không được lưu trữ dữ liệu video/ảnh gốc dưới bất kỳ hình thức nào.
- **`NFR-S06` (Giới hạn Tần suất Rate Limiting):** Giới hạn 60 requests/phút/IP đối với các API thông thường và 10 requests/phút đối với API gọi LLM.
- **`NFR-S07` (Chống lỗ hổng Web):** Chống các lỗ hổng OWASP Top 10 (SQL Injection via JPA Param, XSS via HTML Escaping, CSRF via Stateless JWT).
- **`NFR-S08` (Bảo mật HTTPS):** Toàn bộ lưu lượng mạng được bảo mật qua HTTPS sử dụng Cloudflare Tunnel.
- **`NFR-R01` (Độ tin cậy & Chống lỗi):** Hệ thống có cơ chế Fallback Circuit Breaker / Retry khi LLM API bị timeout quá 5 giây.
- **`NFR-R02` (Khôi phục CSDL):** Hệ thống sao lưu CSDL tự động hàng ngày (Daily MySQL Dump).
- **`NFR-R03` (Môi trường Vận hành VPS):** Hệ thống được triển khai trên VPS 2GB RAM chạy Docker Compose ổn định.
- **`NFR-U01` (Khả năng Sử dụng):** Giao diện Responsive chuẩn Mobile-first, đạt điểm WCAG Accessibility cơ bản, hỗ trợ tiếng Việt.
- **`NFR-M01` (Khả năng Bảo trì):** Mã nguồn tuân thủ kiến trúc 3 tầng (Controller - Service - Repository), Dockerized 100%.
- **`NFR-M02` (Quản lý Lược đồ CSDL):** Sử dụng Flyway để quản lý các phiên bản migration lược đồ CSDL MySQL.

---

## 3. Bảng Yêu cầu Hệ thống (System Requirements) [Khôi phục v1.0; mã mới đánh dấu [Mới]]

### 3.1 Nhóm Xác thực & Người dùng (AUTH)
| Mã YC | Tên Yêu cầu | Mô tả chi tiết | Ưu tiên |
| :---: | :--- | :--- | :---: |
| `AUTH-01` | Đăng ký tài khoản | Đăng ký tài khoản mới bằng Email, Password, Họ tên. Mặc định Role `MEMBER`. | High |
| `AUTH-02` | Đăng nhập JWT | Xác thực tài khoản, trả về JWT Access Token kèm thông tin Role. Sai email hoặc mật khẩu trả cùng một thông báo. | High |
| `AUTH-03` | Phân quyền 2 lớp | Spring Security Interceptor kiểm tra Role và Scope (Dữ liệu) trước khi thực thi API. | High |
| `AUTH-04` | Khóa tài khoản | Admin thực hiện khóa/mở khóa tài khoản người dùng (`status` = `LOCKED`/`ACTIVE`). | High |
| `AUTH-05` [Mới] | Cập nhật hồ sơ | Hội viên cập nhật chiều cao, cân nặng, tỷ lệ mỡ để AI phân tích chính xác hơn. | Medium |

### 3.2 Nhóm Phân tích Tư thế (POSE)
| Mã YC | Tên Yêu cầu | Mô tả chi tiết | Ưu tiên |
| :---: | :--- | :--- | :---: |
| `POSE-01` | Chụp/Chọn ảnh tư thế | Client gọi MediaPipe trích keypoints ảnh FRONT/SIDE (Xử lý tại trình duyệt). | High |
| `POSE-02` | Tính chỉ số hình học | Server tự tính `ratios_json` (vai/hông, tay/thân, đùi/ống chân). | High |
| `POSE-03` | Phát hiện tư thế | Server phát hiện tư thế (đầu đưa trước, vai tròn, hai vai lệch) và lưu vào `findings_json`. | High |
| `POSE-04` | Góp ý điều chỉnh | LLM chỉ diễn đạt lại kết quả server đã tính, không phán trực tiếp. | High |
| `POSE-05` | Bảng quy tắc tư thế | Hệ thống quản lý bộ quy tắc (rules) để xác định tư thế sai/đúng. | Medium |
| `POSE-06` [Mới] | Hiển thị skeleton | Hiển thị khung xương skeleton và các cảnh báo tư thế trực quan trên UI. | High |

### 3.3 Nhóm Phân tích Video Kỹ thuật (VIDEO)
| Mã YC | Tên Yêu cầu | Mô tả chi tiết | Ưu tiên |
| :---: | :--- | :--- | :---: |
| `VIDEO-01` | Chọn video bài tập | Member chọn video từ máy (Xử lý tại trình duyệt, không tải lên server). | High |
| `VIDEO-02` | Trích xuất Keypoints | Frontend chạy MediaPipe Pose trên video, trích xuất chuỗi Keypoints JSON. | High |
| `VIDEO-03` | Phân tích kỹ thuật | Server Rule Engine tính lỗi góc (Độ sâu, Gối đổ, Cong lưng, Lệch hai bên). | High |
| `VIDEO-04` | Đếm Rep & Tốc độ | Server Rule Engine đếm rep và phát hiện rep chậm (`is_slow`). | High |
| `VIDEO-05` | Luồng PT Duyệt | PT xem Skeleton Replay, Duyệt (APPROVED), Sửa (REVISED) hoặc Từ chối (REJECTED). | High |
| `VIDEO-06` | Lưu nhãn video | Hệ thống lưu trữ các nhãn lỗi do PT đánh giá để so sánh với kết quả AI. | High |

### 3.4 Nhóm Nhật ký Tập luyện NLP (LOG)
| Mã YC | Tên Yêu cầu | Mô tả chi tiết | Ưu tiên |
| :---: | :--- | :--- | :---: |
| `LOG-01` | Nhập câu nói tự nhiên | Member nhập text/giọng nói mô tả buổi tập (ví dụ: "Squat 80kg 5x5..."). | High |
| `LOG-02` | Chuyển thành JSON | LLM API parse câu nói thành cấu trúc JSON danh sách Set/Rep/Weight/RPE. | High |
| `LOG-03` | Validate JSON Schema | Kiểm tra cấu trúc; retry tối đa 2 lần nếu sai JSON Schema, quá 2 lần chuyển `PARSE_FAILED`. | High |
| `LOG-04` | Ẩn danh PII | `PiiMaskingService` lọc che thông tin cá nhân trước khi gọi LLM API. | High |
| `LOG-05` | PT Duyệt nhật ký | PT xem xét, duyệt hoặc chỉnh sửa (REVISED) nhật ký tập luyện của hội viên. | High |
| `LOG-06` | Lưu nhật ký tập | Lưu trữ chính thức dữ liệu tập luyện sau khi đã được duyệt hoặc auto-approve. | High |

### 3.5 Nhóm Tiến độ & Cảnh báo (PROG)
| Mã YC | Tên Yêu cầu | Mô tả chi tiết | Ưu tiên |
| :---: | :--- | :--- | :---: |
| `PROG-01` | Biểu đồ tiến độ | Render biểu đồ tiến độ 1RM theo thời gian qua Recharts. | High |
| `PROG-02` | Cảnh báo tự động | Scheduler quét dữ liệu sinh alert (Missed session, Fast load, Plateau). | High |
| `PROG-03` | Tóm tắt tuần bằng LLM | Hệ thống tự động tổng hợp tóm tắt kết quả tập luyện hàng tuần qua LLM. | Low |
| `PROG-04` [Mới] | Công thức tính 1RM | Áp dụng công thức Epley để tính sức mạnh tối đa ước tính cho mỗi set tập. | High |
| `PROG-05` [Mới] | Tác vụ Scheduler | Hệ thống chạy ngầm định kỳ 00:00 hàng ngày để cập nhật trạng thái tiến độ. | High |

### 3.6 Nhóm Đo độ chính xác (ACC)
| Mã YC | Tên Yêu cầu | Mô tả chi tiết | Ưu tiên |
| :---: | :--- | :--- | :---: |
| `ACC-01` | Thu thập nhãn chuẩn | Admin chọn video vào Evaluation Set; PT (2-3 người) gắn nhãn lỗi chuẩn trên tập mẫu chọn lọc chất lượng (~20–30 video đủ 3 bài và 4 loại lỗi). | High |
| `ACC-02` | Báo cáo % chính xác | Hiển thị tỷ lệ Precision/Recall của AI so với nhãn đa số từ PT, theo từng loại lỗi. | High |

### 3.7 Nhóm Quản trị (ADM)
| Mã YC | Tên Yêu cầu | Mô tả chi tiết | Ưu tiên |
| :---: | :--- | :--- | :---: |
| `ADM-01` [Mới] | Phân công PT | Admin thực hiện gán Trainer cho Member để phân quyền quản lý. | High |
| `ADM-02` [Mới] | Dashboard Quản trị | Hiển thị thống kê tổng quan người dùng, hiệu năng AI và audit logs. | High |

### 3.8 Nhóm Triển khai & Kiểm thử (DEPLOY / QA)
| Mã YC | Tên Yêu cầu | Mô tả chi tiết | Ưu tiên |
| :---: | :--- | :--- | :---: |
| `DEPLOY-01` | Deploy VPS | Docker + CI/CD GitHub Actions lên VPS 2GB. | High |
| `DEPLOY-02` | Landing page | Landing page + hướng dẫn onboarding. | High |
| `DEPLOY-03` | Người dùng thật | Mời từ nhóm vibe code / gym, ít nhất 20 người dùng thật trải nghiệm và phản hồi. | High |
| `DEPLOY-04` [Mới] | HTTPS Cloudflare | Cấu hình SSL/TLS qua Cloudflare Tunnel cho toàn bộ API. | High |
| `QA-01` | Kiểm thử tải | Kiểm thử tải cơ bản cho API (đề xuất 100 CCU). | Medium |
| `QA-02` | Kiểm thử bảo mật | Kiểm thử bảo mật cơ bản (OWASP Top 10). | Medium |
| `QA-03` | Viết báo cáo đồ án | Báo cáo đồ án đầy đủ. | High |
| `QA-04` | Slide & Video Demo | Slide bảo vệ + video demo sản phẩm. | High |
| `QA-05` [Mới] | Kiểm thử chức năng | Đảm bảo 100% Use Case hoạt động đúng như đặc tả. | High |
| `QA-06` [Mới] | Kiểm thử UI/UX | Đảm bảo giao diện responsive và đạt tiêu chuẩn trải nghiệm người dùng. | Medium |

---

## 4. Bảng truy vết yêu cầu (Traceability Matrix)
| Mã Yêu cầu | Use Case | API Endpoint | Quy tắc / NFR |
| :---: | :---: | :--- | :---: |
| `AUTH-01` | UC-01 | `POST /api/v1/auth/register` | BR-07, BR-11 |
| `AUTH-02` | UC-01 | `POST /api/v1/auth/login` | NFR-S01 |
| `AUTH-03` | UC-01 | N/A (Spring Security) | NFR-S04 |
| `AUTH-04` | UC-10 | `PATCH /api/v1/admin/users/{id}/status` | - |
| `AUTH-05` | UC-01 | `PATCH /api/v1/users/me` | NFR-S04 |
| `POSE-01` | UC-02 | `POST /api/v1/posture/analyze` | BR-02 |
| `POSE-02` | UC-02 | N/A (Server Logic) | - |
| `POSE-03` | UC-02 | N/A (Server Logic) | - |
| `POSE-04` | UC-02 | N/A (LLM Gateway) | BR-03 |
| `POSE-05` | UC-02 | N/A (Database Rule) | - |
| `POSE-06` | UC-02 | N/A (UI) | - |
| `VIDEO-01` | UC-03 | N/A (UI) | BR-02 |
| `VIDEO-02` | UC-03 | N/A (UI) | BR-02 |
| `VIDEO-03` | UC-03 | `POST /api/v1/video/analyze` | BR-01, BR-02, BR-04 |
| `VIDEO-04` | UC-03 | N/A (Server Logic) | - |
| `VIDEO-05` | UC-06 | `GET /api/v1/pt/members`, `GET /api/v1/pt/reviews/pending`, `PUT /api/v1/pt/reviews/videos/{id}` | BR-04 |
| `VIDEO-06` | UC-07 | `GET /api/v1/pt/eval-videos`, `POST /api/v1/pt/labels` | BR-13 |
| `LOG-01` | UC-04 | `POST /api/v1/workout-logs`, `PUT /api/v1/workout-logs/{id}` | BR-03, BR-08, BR-12 |
| `LOG-02` | UC-04 | N/A (LLM Gateway) | - |
| `LOG-03` | UC-04 | N/A (Service) | BR-08 |
| `LOG-04` | UC-04 | N/A (Service) | BR-03 |
| `LOG-05` | UC-06 | `PUT /api/v1/pt/reviews/logs/{id}` | BR-04 |
| `LOG-06` | UC-04 | N/A (Database) | BR-12 |
| `PROG-01` | UC-05 | `GET /api/v1/progress/metrics` | BR-12 |
| `PROG-02` | UC-11 | N/A (Scheduler) | BR-05 |
| `PROG-03` | UC-05 | N/A (LLM Gateway) | - |
| `PROG-04` | UC-05 | N/A (Server Logic) | BR-06 |
| `PROG-05` | UC-11 | N/A (Scheduler) | - |
| `ACC-01` | UC-07, UC-08 | `PATCH /api/v1/admin/video-analyses/{id}/eval-set`, `GET /api/v1/pt/eval-videos`, `POST /api/v1/pt/labels` | BR-13 |
| `ACC-02` | UC-08 | `GET /api/v1/admin/accuracy-report` | BR-14 |
| `ADM-01` | UC-09 | `POST /api/v1/admin/assignments` | - |
| `ADM-02` | UC-08 | `GET /api/v1/admin/dashboard` | - |
| `DEPLOY-01` | N/A | N/A (DevOps – GitHub Actions) | NFR-R03, NFR-M02 |
| `DEPLOY-02` | N/A | N/A (UI/Landing) | - |
| `DEPLOY-03` | N/A | N/A (UAT) | - |
| `DEPLOY-04` | N/A | N/A (DevOps) | NFR-S08 |
| `QA-01` | N/A | N/A (Kiểm thử tải) | NFR-P01 |
| `QA-02` | N/A | N/A (Kiểm thử bảo mật) | NFR-S07 |
| `QA-03` | N/A | N/A (Tài liệu) | - |
| `QA-04` | N/A | N/A (Tài liệu) | - |
| `QA-05` | N/A | N/A (Kiểm thử) | - |
| `QA-06` | N/A | N/A (Kiểm thử) | NFR-U01 |

---

## 5. Đặc tả Chi tiết các Use Case (UC Specs)

### 5.1 UC-01: Xác thực & Quản lý Tài khoản (Auth)
- **Tác nhân:** Guest, Member, Trainer, Admin.
- **Pre-condition:** Hệ thống hoạt động, người dùng có kết nối mạng.
- **Post-condition:** Đăng nhập thành công trả về JWT Token và thông tin User Profile.
- **Luồng cơ bản:**
  1. Người dùng gửi yêu cầu Đăng ký (`/api/v1/auth/register`) hoặc Đăng nhập (`/api/v1/auth/login`).
  2. Server kiểm tra định dạng email và mật khẩu (BR-11).
  3. Khi đăng ký: Server hash password bằng BCrypt, lưu `users` với role `MEMBER`, `status = ACTIVE` (BR-07).
  4. Khi đăng nhập: Server xác thực password hash, sinh JWT Token chứa claims (`userId`, `role`).
- **Luồng ngoại lệ:**
  - Email đã tồn tại ──▶ Trả lỗi `409 Conflict` (`MSG-08`).
  - Sai email hoặc mật khẩu ──▶ Trả lỗi `401 Unauthorized` với cùng một thông báo (`MSG-09`).
  - Tài khoản bị khóa (`status = LOCKED`) ──▶ Trả lỗi `403 Forbidden` (`MSG-04`).

---

### 5.2 UC-02: Chụp & Phân tích Tư thế Ảnh tĩnh (Posture Analysis)
- **Tác nhân:** Member.
- **Pre-condition:** Đã đăng nhập vai trò `MEMBER`.
- **Post-condition:** Lưu kết quả phân tích vào bảng `posture_analyses`.
- **Luồng cơ bản `[Thay đổi so với v1.0: Server tính tỷ lệ & phát hiện lỗi trước, LLM diễn đạt sau]`:**
  1. Member chọn ảnh tư thế (xử lý tại trình duyệt, không tải lên server) và chọn góc nhìn (`FRONT` hoặc `SIDE`).
  2. Client chạy MediaPipe Pose trích xuất tọa độ Keypoints JSON.
  3. Client gửi `keypoints_json` + `view_type` lên Server API `POST /api/v1/posture/analyze`.
  4. Server Rule Engine tự động tính toán các tỷ lệ hình học (`ratios_json`) và xác định danh sách phát hiện lỗi (`findings_json`, ví dụ: `FORWARD_HEAD`, `ROUNDED_SHOULDER`, `UNEVEN_SHOULDER`).
  5. Server gửi `ratios_json` và `findings_json` sang LLM API để diễn đạt lại thành đoạn văn bản nhận xét tự nhiên (`ai_feedback`).
  6. Server lưu toàn bộ dữ liệu vào `posture_analyses` và trả kết quả cho Client.
- **Luồng ngoại lệ:** Không phát hiện khung xương người ──▶ Báo lỗi `MSG-02`.

---

### 5.3 UC-03: Phân tích Video Kỹ thuật (Video Analysis)
- **Tác nhân:** Member.
- **Pre-condition:** Đã đăng nhập vai trò `MEMBER`.
- **Post-condition:** Tạo bản ghi `video_analyses` và danh sách `rep_results`.
- **Luồng cơ bản:**
  1. Member chọn bài tập (`SQUAT`/`BENCH_PRESS`/`DEADLIFT`) và chọn video (xử lý tại trình duyệt, không tải lên server).
  2. Client chạy MediaPipe Pose trích xuất chuỗi Keypoints JSON từng frame trên trình duyệt.
  3. Client gửi `keypoints_json`, `exercise`, `fps`, `frame_count` lên Server `POST /api/v1/video/analyze`.
  4. Server Rule Engine phân tích góc gập khớp qua từng Rep, tính các chỉ số kỹ thuật: `depth_ok`, `knee_valgus`, `back_rounding`, `asymmetry`, `is_slow`.
  5. Server gửi các chỉ số đã tính sang LLM API để diễn đạt lại thành lời khuyên tổng quan (`ai_feedback`).
  6. Server kiểm tra phân công PT:
     - Nếu Member có PT (`trainer_id IS NOT NULL`) ──▶ Đặt `status = PENDING_REVIEW`, thông báo `MSG-06`.
     - Nếu Member chưa có PT (`trainer_id IS NULL`) ──▶ Đặt `status = AUTO_APPROVED`, thông báo `MSG-10`.
  7. Lưu DB và trả về kết quả cho Member.
- **Luồng ngoại lệ:** Video không đủ tiêu chuẩn (không thấy khớp) ──▶ Trả lỗi `MSG-02`.

---

### 5.4 UC-04: Ghi Nhật ký Tập bằng Ngôn ngữ Tự nhiên (Workout Log)
- **Tác nhân:** Member.
- **Pre-condition:** Đã đăng nhập vai trò `MEMBER`.
- **Post-condition:** Lưu bản ghi `workout_sessions` và các `workout_sets`.
- **Luồng cơ bản:**
  1. Member nhập đoạn văn bản mô tả buổi tập (hoặc nói qua Speech-to-Text).
  2. Server chạy `PiiMaskingService` ẩn danh các thông tin cá nhân (BR-03).
  3. Server gọi LLM API với Structured Output prompt để parse chuỗi văn bản thành JSON.
  4. Server validate JSON Schema thu được.
  5. Nếu hợp lệ: Lưu `workout_sessions` và danh sách `workout_sets` tương ứng theo BR-04. Có PT ──▶ `status = PENDING_REVIEW`, thông báo `MSG-06`. Không có PT ──▶ `status = AUTO_APPROVED`, thông báo `MSG-10`.
- **Luồng ngoại lệ:** LLM trả về sai cấu trúc JSON hoặc timeout ──▶ Server retry tối đa 2 lần. Sau 2 lần thất bại, lưu bản ghi `workout_sessions` với trạng thái `PARSE_FAILED` (`parse_attempts = 2`), báo lỗi `MSG-05` để Member tự sửa tay trên UI và gửi lại qua `PUT /api/v1/workout-logs/{id}` (chuyển sang `PENDING_REVIEW` nếu có PT hoặc `AUTO_APPROVED` nếu chưa có PT theo BR-04).

---

### 5.5 UC-05: Theo dõi Tiến độ & Cảnh báo (Progress & Alerts)
- **Tác nhân:** Member.
- **Pre-condition:** Đã đăng nhập vai trò `MEMBER`.
- **Post-condition:** Hiển thị biểu đồ tiến độ 1RM và danh sách cảnh báo.
- **Luồng cơ bản:**
  1. Member truy cập trang Tiến độ `/app/progress`.
  2. Server lấy danh sách `workout_sets` hợp lệ (BR-12), tính chỉ số 1RM từng buổi tập theo công thức Epley (BR-06).
  3. Server lấy danh sách các cảnh báo chưa đọc từ `progress_alerts`.
  4. Client render biểu đồ 1RM theo thời gian qua Recharts và hiển thị thông báo.

---

### 5.6 UC-06: PT Duyệt & Chỉnh sửa Đánh giá (Trainer Review)
- **Tác nhân:** Trainer.
- **Pre-condition:** Đã đăng nhập vai trò `TRAINER`.
- **Post-condition:** Cập nhật trạng thái `video_analyses` hoặc `workout_sessions` thành `APPROVED`, `REVISED`, hoặc `REJECTED`.
- **Luồng cơ bản:**
  1. Trainer xem danh sách hội viên được phân công (`GET /api/v1/pt/members`) và mở trang Duyệt bài `/pt/reviews` (`GET /api/v1/pt/reviews/pending`) hiển thị danh sách video và nhật ký đang `PENDING_REVIEW` của các Member thuộc quyền phụ trách.
  2. Trainer bấm chọn bài tập, xem `SkeletonReplay` 2D (dựng từ `keypoints_json`) và đọc nhận xét từ AI (hoặc xem chi tiết nhật ký buổi tập).
  3. Trainer đưa ra quyết định qua `PUT /api/v1/pt/reviews/videos/{id}` (cho `video_analyses`) hoặc `PUT /api/v1/pt/reviews/logs/{id}` (cho `workout_sessions`):
     - **Bấm Duyệt (`APPROVED`):** Giữ nguyên nhận xét của AI.
     - **Bấm Sửa (`REVISED`):** Nhập thêm/sửa nhận xét chuyên môn vào `final_feedback`.
     - **Bấm Từ chối (`REJECTED`):** Đánh dấu bài tập không hợp lệ, kèm lý do để Member xem và gửi lại.
  4. Server cập nhật CSDL và gửi thông báo cho Member (`MSG-07`).

---

### 5.7 UC-07: Gắn nhãn Lỗi chuẩn Evaluation Set (Accuracy Labeling)
- **Tác nhân:** Trainer.
- **Pre-condition:** Đã đăng nhập vai trò `TRAINER`. Video đã được Admin đưa vào Evaluation Set (`in_eval_set = TRUE`).
- **Post-condition:** Lưu/Cập nhật bản ghi vào bảng `video_labels`.
- **Luồng cơ bản `[Thay đổi v1.0: Tính năng tạo bộ dữ liệu chuẩn ẩn danh cho hệ thống]`:**
  1. Trainer truy cập giao diện Gắn nhãn `/pt/labels`. Hệ thống gọi `GET /api/v1/pt/eval-videos`, chỉ liệt kê video có `in_eval_set = TRUE`, hiển thị ẩn danh (không tên, cân nặng, % mỡ của hội viên).
  2. Trainer chọn video, xem lại `SkeletonReplay` theo từng Rep.
  3. Trainer đánh dấu nhãn thực tế cho từng lỗi (`SHALLOW_DEPTH`, `KNEE_VALGUS`, `BACK_ROUNDING`, `ASYMMETRY`) với trạng thái `is_error` (True/False).
  4. Server lưu dữ liệu vào bảng `video_labels` (đảm bảo Constraint Unique theo `video_analysis_id`, `trainer_id`, `rep_index`, `error_type`).
  5. Nhãn chuẩn (Ground Truth) được xác định theo BR-13 (đa số 2-3 PT; hòa thì loại rep khỏi phép tính).

---

### 5.8 UC-08: Dashboard Báo cáo Độ chính xác AI & Quản trị (Admin/Trainer Dashboard)
- **Tác nhân:** Admin, Trainer.
- **Pre-condition:** Đã đăng nhập vai trò `ADMIN` hoặc `TRAINER`.
- **Post-condition:** Hiển thị chỉ số độ chính xác AI (Precision / Recall).
- **Luồng cơ bản `[Thay đổi v1.0: Xác định rõ tác nhân Admin/Trainer và thuật toán so sánh]`:**
  1. Tác nhân truy cập Dashboard `/admin/dashboard` (Admin) hoặc `/pt/dashboard` (Trainer).
  2. Server so từng cột lỗi trong `rep_results` với nhãn chuẩn (đa số theo BR-13), ánh xạ theo BR-14:
     - `SHALLOW_DEPTH` ↔ `NOT depth_ok`
     - `KNEE_VALGUS` ↔ `knee_valgus`
     - `BACK_ROUNDING` ↔ `back_rounding`
     - `ASYMMETRY` ↔ `asymmetry`
  3. Server tính toán chỉ số cho từng loại lỗi:
     $$\text{Precision} = \frac{TP}{TP + FP}, \quad \text{Recall} = \frac{TP}{TP + FN}$$
  4. Hiển thị báo cáo thống kê dưới dạng biểu đồ phần trăm độ chính xác cho từng loại lỗi.
  5. Chỉ hiển thị dữ liệu ẩn danh (không tên, không `weight_kg`, không `body_fat_pct` theo `NFR-S04`). Trainer chỉ xem báo cáo tổng hợp ẩn danh.
- **Luồng thay thế (Admin chọn video vào Evaluation Set):**
  1. Admin chọn một bản ghi `video_analyses` trên `/admin/dashboard`.
  2. Admin bật `in_eval_set` qua `PATCH /api/v1/admin/video-analyses/{id}/eval-set`.
  3. Server cập nhật `in_eval_set = TRUE` và ghi `audit_logs`; video xuất hiện trong danh sách gắn nhãn của Trainer (UC-07).

---

### 5.9 UC-09: Phân công PT cho Hội viên (PT Assignment)
- **Tác nhân:** Admin.
- **Pre-condition:** Đã đăng nhập vai trò `ADMIN`.
- **Post-condition:** Cập nhật `trainer_id` trong `member_profiles`.
- **Luồng cơ bản:**
  1. Admin mở trang `/admin/assignments`.
  2. Chọn Member từ danh sách và chọn PT từ Dropdown.
  3. Bấm "Lưu phân công", Server cập nhật cột `trainer_id` tương ứng trong `member_profiles` và ghi `audit_logs`.

---

### 5.10 UC-10: Khóa / Mở tài khoản Người dùng (User Management)
- **Tác nhân:** Admin.
- **Pre-condition:** Đã đăng nhập vai trò `ADMIN`.
- **Post-condition:** Trạng thái user thay đổi `ACTIVE` ⇄ `LOCKED`.
- **Luồng cơ bản:**
  1. Admin mở trang Quản lý tài khoản `/admin/users`.
  2. Tìm kiếm người dùng theo Email/Tên và bấm nút "Khóa" hoặc "Mở khóa".
  3. Server gửi API `PATCH /api/v1/admin/users/{id}/status`, cập nhật `users.status`.
  4. Nếu bị khóa, toàn bộ JWT Token hiện tại của user đó sẽ bị từ chối ở các yêu cầu tiếp theo (`MSG-04`).

---

### 5.11 UC-11: Sinh Cảnh báo Tự động (Scheduler Task)
- **Tác nhân:** Scheduler (Hệ thống ngầm).
- **Pre-condition:** Cron job kích hoạt vào lúc 00:00 UTC+7 hàng ngày.
- **Post-condition:** Sinh các bản ghi tương ứng trong `progress_alerts`.
- **Luồng cơ bản:**
  1. Scheduler quét toàn bộ Member trong hệ thống (chỉ dữ liệu hợp lệ theo BR-12).
  2. Áp dụng quy tắc `BR-05`:
     - Bỏ tập $\ge 7$ ngày ──▶ Sinh alert `MISSED_SESSION`.
     - Tăng tạ $> 10\%$/tuần ──▶ Sinh alert `FAST_LOAD_INCREASE`.
     - Chững tạ 1RM $\ge 3$ tuần ──▶ Sinh alert `PLATEAU`.
  3. Lưu các cảnh báo mới vào `progress_alerts`.

---

## 6. Thiết kế API & Xử lý Lỗi (API Design & Error Handling) `[Bổ sung v1.0]`

### 6.1 Danh sách RESTful API Endpoints
| HTTP Method | API Endpoint | Mô tả chức năng | Quyền truy cập (Role) |
| :---: | :--- | :--- | :---: |
| `POST` | `/api/v1/auth/register` | Đăng ký tài khoản mới | Public |
| `POST` | `/api/v1/auth/login` | Đăng nhập nhận JWT Token | Public |
| `GET` | `/api/v1/users/me` | Lấy thông tin cá nhân hiện tại | Authenticated |
| `PATCH` | `/api/v1/users/me` | Cập nhật hồ sơ cá nhân | MEMBER |
| `POST` | `/api/v1/posture/analyze` | Gửi keypoints ảnh tư thế | MEMBER |
| `POST` | `/api/v1/video/analyze` | Gửi keypoints video kỹ thuật | MEMBER |
| `GET` | `/api/v1/video/analyses` | Xem lịch sử phân tích video | MEMBER, TRAINER |
| `POST` | `/api/v1/workout-logs` | Ghi nhật ký tập tự nhiên | MEMBER |
| `PUT` | `/api/v1/workout-logs/{id}` | Member sửa tay & gửi lại nhật ký khi `PARSE_FAILED` | MEMBER |
| `GET` | `/api/v1/workout-logs` | Xem danh sách nhật ký tập | MEMBER, TRAINER |
| `GET` | `/api/v1/progress/metrics` | Lấy chỉ số tiến độ 1RM & Cảnh báo | MEMBER |
| `GET` | `/api/v1/pt/members` | PT xem danh sách hội viên được phân công | TRAINER |
| `GET` | `/api/v1/pt/reviews/pending` | Lấy danh sách video & nhật ký chờ PT duyệt | TRAINER |
| `PUT` | `/api/v1/pt/reviews/videos/{id}` | PT Duyệt / Sửa / Từ chối kết quả phân tích video (`video_analyses`) | TRAINER |
| `PUT` | `/api/v1/pt/reviews/logs/{id}` | PT Duyệt / Sửa / Từ chối nhật ký tập (`workout_sessions`) | TRAINER |
| `GET` | `/api/v1/pt/eval-videos` | PT xem danh sách video Evaluation Set (`in_eval_set = TRUE`) ẩn danh để gắn nhãn | TRAINER |
| `POST` | `/api/v1/pt/labels` | PT Gắn nhãn lỗi chuẩn | TRAINER |
| `GET` | `/api/v1/admin/users` | Quản lý danh sách tài khoản | ADMIN |
| `PATCH` | `/api/v1/admin/users/{id}/status` | Khóa / Mở khóa tài khoản | ADMIN |
| `POST` | `/api/v1/admin/assignments` | Phân công PT cho Member | ADMIN |
| `PATCH` | `/api/v1/admin/video-analyses/{id}/eval-set` | Đưa video vào / ra khỏi Evaluation Set | ADMIN |
| `GET` | `/api/v1/admin/dashboard` | Thống kê tổng quan quản trị | ADMIN |
| `GET` | `/api/v1/admin/accuracy-report` | Xem Báo cáo độ chính xác AI (ẩn danh) | ADMIN, TRAINER |

### 6.2 Mã Lỗi HTTP Chuẩn Hệ thống
| Mã HTTP | Tên Mã Lỗi | Giải thích & Ngữ cảnh |
| :---: | :--- | :--- |
| `400` | `BAD_REQUEST` | Dữ liệu đầu vào sai định dạng hoặc thiếu trường bắt buộc |
| `401` | `UNAUTHORIZED` | JWT Token không hợp lệ, hết hạn hoặc sai thông tin đăng nhập |
| `403` | `FORBIDDEN` | Không có quyền truy cập tài nguyên (Ví dụ: Member xem dữ liệu người khác, Tài khoản bị LOCKED) |
| `404` | `NOT_FOUND` | Không tìm thấy tài nguyên yêu cầu trong CSDL |
| `409` | `CONFLICT` | Trùng lặp dữ liệu UNIQUE (Ví dụ: Email đã tồn tại) |
| `422` | `UNPROCESSABLE_ENTITY` | Lỗi nghiệp vụ (Ví dụ: Keypoints JSON không đủ điều kiện phân tích) |
| `429` | `TOO_MANY_REQUESTS` | Vượt quá giới hạn Rate Limit request |
| `500` | `INTERNAL_SERVER_ERROR` | Lỗi không xác định phía Server |
| `503` | `SERVICE_UNAVAILABLE` | LLM Gateway API bị ngắt kết nối hoặc Timeout |

---

## 7. Kiến trúc Hệ thống & Triển khai (Architecture & DevOps) `[Bổ sung v1.0]`

### 7.1 Mô hình Kiến trúc Phân tầng (3-Tier Architecture)
Hệ thống được thiết kế theo mô hình 3 tầng tiêu chuẩn Spring Boot:
1. **Presentation Layer (Controllers):** Tiếp nhận HTTP Request, validate DTOs bằng `@Valid`, xử lý phân quyền `@PreAuthorize` và trả về `ResponseEntity<ApiResponse<T>>`.
2. **Business Layer (Services & Rule Engine):** Thực thi logic nghiệp vụ, tích hợp `PiiMaskingService`, tính toán công thức hình học / 1RM Epley, gọi LLM API via Spring `RestClient`.
3. **Data Access Layer (Repositories):** Thao tác CSDL MySQL thông qua Spring Data JPA & Hibernate, hỗ trợ custom native query cho báo cáo thống kê.

### 7.2 Cấu hình Mô hình Triển khai (DevOps Specs)
- **Môi trường Server (VPS):** 1 CPU Core, 2GB RAM, 25GB SSD Storage, OS Ubuntu 22.04 LTS.
- **Đóng gói Docker Compose:**
  - `frontend`: Container Nginx phục vụ Static Build React Vite (Port 80/443).
  - `backend`: Container Spring Boot 3 Java 21 OpenJDK (Port 8080).
  - `db`: Container MySQL 8.0 với Persistent Volume (Port 3306).
- **CI/CD:** GitHub Actions (gradle build, tsc, vite build, docker compose build); deploy bằng `docker compose -f compose.prod.yaml up -d --build`, kiểm tra `/actuator/health`.
- **Định tuyến HTTPS Security:** Cloudflare Tunnel kết nối bảo mật từ VPS tới Cloudflare Edge mà không cần mở Port Router trực tiếp.
- **Bí mật:** `JWT_SECRET`, LLM API key lưu trong `.env` (đã `.gitignore`).

---

## 8. Mã Thông báo Hệ thống (MSG Codes) & Shared Components

### 8.1 Mã Thông báo (MSG)
| Mã MSG | Loại | Nội dung hiển thị | Ngữ cảnh sử dụng |
| :---: | :--- | :--- | :--- |
| `MSG-01` | Success | Đã lưu dữ liệu thành công! | Lưu hồ sơ, nhật ký tập |
| `MSG-02` | Error | Không thể nhận diện khung xương từ video/ảnh. Vui lòng kiểm tra lại góc quay. | MediaPipe không trích xuất được keypoints |
| `MSG-03` | Warning | Cảnh báo: Bạn đã không ghi nhận nhật ký tập luyện trong 7 ngày qua! | Cảnh báo bỏ tập từ Scheduler |
| `MSG-04` | Error | Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Quản trị viên. | Đăng nhập khi status = LOCKED |
| `MSG-05` | Error | AI không thể parse dữ liệu sau 2 lần thử. Vui lòng chỉnh sửa nhật ký thủ công. | Lỗi LLM Parse nhật ký (UC-04) |
| `MSG-06` | Success | Đã gửi kết quả phân tích cho PT duyệt thành công. | Submit video/nhật ký khi có PT |
| `MSG-07` | Success | Đã cập nhật trạng thái duyệt bài tập. | PT hoàn tất Review (UC-06) |
| `MSG-08` | Error | Email này đã được sử dụng. Vui lòng chọn email khác. | Đăng ký tài khoản trùng Email |
| `MSG-09` | Error | Email hoặc mật khẩu không chính xác. | Đăng nhập thất bại |
| `MSG-10` | Success | Đã có kết quả phân tích. | Khi bản ghi AUTO_APPROVED (UC-03, UC-04) |

### 8.2 Shared Components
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

## 9. Kế hoạch Sprint (8 Tuần: 14/12/2026 – 07/02/2027) & Trạng thái Công việc

> Lộ trình 1,5–2 tháng (20 giờ/tuần, tổng quỹ 160 giờ): **Tuần 1–6** hoàn thiện toàn bộ 11 UC + Deploy VPS + thu thập nhãn Evaluation Set chất lượng; **Tuần 7–8** kiểm thử toàn diện, UAT, chốt số liệu báo cáo, slide & bảo vệ.

| Tuần / Sprint | Thời gian | Use Cases | Công việc Kỹ thuật Chi tiết | Phân công | Trạng thái |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **Tuần 1** | 14/12 – 20/12/2026 | `UC-01`, `UC-09`, `UC-10` | Khởi tạo Repo, Spring Boot 3 (Gradle), React 18/Vite, Flyway Migration 11 bảng, Docker Compose, GitHub Actions CI, Auth JWT + RBAC, Admin APIs. | Nguyễn Thế Kiên | Chưa bắt đầu |
| **Tuần 2** | 21/12 – 27/12/2026 | `UC-02` | MediaPipe Pose client-side cho ảnh FRONT/SIDE, `PoseOverlay`, Rule Engine tỉ lệ & lỗi tư thế, tích hợp Gemini API diễn đạt góp ý. | Nguyễn Thế Kiên | Chưa bắt đầu |
| **Tuần 3** | 28/12 – 03/01/2027 | `UC-03` | MediaPipe client trích xuất keypoints video + `CameraGuide`, Rule Engine 3 bài (SQUAT/BENCH_PRESS/DEADLIFT), đếm rep & tốc độ, Gemini diễn đạt + BR-04. | Nguyễn Thế Kiên | Chưa bắt đầu |
| **Tuần 4** | 04/01 – 10/01/2027 | `UC-04` | `PiiMaskingService` (BR-03), Gemini Structured Output JSON, Bean Validation, retry 2 lần → `PARSE_FAILED` (BR-08), luồng sửa tay `PUT /api/v1/workout-logs/{id}`. | Nguyễn Thế Kiên | Chưa bắt đầu |
| **Tuần 5** | 11/01 – 17/01/2027 | `UC-05`, `UC-06`, `UC-11` | `SkeletonReplay` 2D, `ReviewCard`, PT duyệt video & nhật ký (`APPROVED`/`REVISED`/`REJECTED`), biểu đồ 1RM Epley (Recharts), Scheduler 00:00 UTC+7 sinh cảnh báo. | Nguyễn Thế Kiên | Chưa bắt đầu |
| **Tuần 6** | 18/01 – 24/01/2027 | `UC-07`, `UC-08`, `DEPLOY` | Admin bật `in_eval_set`, PT gắn nhãn ẩn danh, Majority Voting (BR-13) + Precision/Recall 4 lỗi (BR-14), Deploy VPS 2GB (Nginx + Cloudflare Tunnel), thu nhãn ~20–30 video chất lượng. | Nguyễn Thế Kiên | Chưa bắt đầu |
| **Tuần 7** | 25/01 – 31/01/2027 | `QA`, `DEPLOY-03` | Kiểm thử tích hợp 11 UC, kiểm thử bảo mật cơ bản (RBAC, PII, Rate Limit), UAT người dùng thật, tinh chỉnh ngưỡng Rule Engine, chốt số liệu độ chính xác & viết báo cáo phần 1. | Nguyễn Thế Kiên | Chưa bắt đầu |
| **Tuần 8** | 01/02 – 07/02/2027 | `QA-03`, `QA-04` | Hoàn thiện báo cáo đồ án phần 2, README, slide bảo vệ, quay video demo & tập dượt bảo vệ. | Nguyễn Thế Kiên | Chưa bắt đầu |

---

## 10. Vấn đề Mở & Quyết định Thiết kế (Open Issues)

1. **Không lưu trữ Video gốc (Quyết định Chốt):**
   - *Ràng buộc:* Server tuyệt đối không lưu file video/ảnh gốc để đảm bảo quyền riêng tư (`NFR-S05`) và tiết kiệm tài nguyên VPS 2GB RAM.
   - *Giải pháp:* Client trích xuất `keypoints_json` và truyền lên Server. PT xem lại động tác qua màn hình dựng lại khung xương 2D (`SkeletonReplay`).
2. **Cơ chế Tự động Duyệt (AUTO_APPROVED):**
   - *Tình huống:* Hội viên chưa được gán PT (`trainer_id IS NULL`).
   - *Giải pháp:* Hệ thống tự động chuyển trạng thái bài tập/nhật ký sang `AUTO_APPROVED` để không làm gián đoạn trải nghiệm người dùng.
3. **Độ chính xác của AI & Bộ dữ liệu Chuẩn (Evaluation Set):**
   - *Giải pháp:* Admin chọn video vào Evaluation Set; PT sử dụng `UC-07` để gắn nhãn chuẩn (`video_labels`). Hệ thống đo Precision/Recall thực tế để cải thiện Rule Engine trong tương lai.
   - *Hạn chế:* PT có thể khó nhận ra lỗi nhẹ (gối đổ nhẹ, lưng tròn nhẹ) trên skeleton 2D, ảnh hưởng độ tin cậy của nhãn.
4. **Backlog v2.2:** Trình bày đầy đủ từng UC theo template PhimBooking (Trigger, Ưu tiên, Luồng thay thế, Giao diện, Bảng trường dữ liệu).
