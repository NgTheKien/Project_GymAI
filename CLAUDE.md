# CLAUDE.md — Quy tắc làm việc & Sự thật cố định dự án GymAI

## 1. Thông tin dự án
- **Tên dự án:** GymAI — Trợ lý phân tích kỹ thuật tập gym bằng AI (đồ án tốt nghiệp, 1 người thực hiện: **Nguyễn Thế Kiên**).
- **Giảng viên hướng dẫn:** Ngọ Văn Quý.
- **Repo chuẩn duy nhất:** `https://github.com/NgTheKien/Project_GymAI` (KHÔNG đụng repo GymFlow hay repo khác).
- **Nguồn chuẩn đặc tả:** `docs/SRS_v2.0.md` (header **Phiên bản 2.1**). Nếu Google Docs hoặc Google Sheet mâu thuẫn với SRS thì SRS đúng, ghi lại chỗ mâu thuẫn để đồng bộ.
- **Lộ trình:** **8 tuần** (1,5–2 tháng), từ **14/12/2026** đến **07/02/2027**, khoảng **20 giờ/tuần** (quỹ 160 giờ): Tuần 1–6 hoàn thiện 11 UC + Deploy VPS + Evaluation Set; Tuần 7–8 kiểm thử toàn diện, UAT, báo cáo & bảo vệ.

## 2. Sự thật cố định (KHÔNG ĐƯỢC LÀM TRÁI)
- **Sản phẩm:** Web app responsive phân tích kỹ thuật tập gym bằng AI (tư thế ảnh + video 3 bài), ghi nhật ký tập bằng câu nói tiếng Việt, theo dõi tiến bộ 1RM & cảnh báo, có luồng PT duyệt kết quả AI và đo độ chính xác AI so với nhãn PT.
- **Tech stack cố định:**
  - **Frontend:** React 18 + TypeScript + Vite + Tailwind CSS + Recharts + `@mediapipe/pose` chạy trên trình duyệt client.
  - **Backend:** Java 21 + Spring Boot 3.3.x (**Gradle**, Spring Web, Spring Security JWT HS256, Spring Data JPA, Spring `RestClient`).
  - **AI / LLM:** **Gemini API** qua Spring `RestClient` (Structured Output JSON).
  - **Database:** **MySQL 8.0** (InnoDB, `utf8mb4`) + **Flyway** migration cho đúng **11 bảng** trong SRS (**KHÔNG dùng PostgreSQL**).
  - **DevOps & CI:** Docker Compose (frontend Nginx + backend Spring Boot + db MySQL) + Cloudflare Tunnel (HTTPS) trên VPS 2GB RAM; CI bằng GitHub Actions (`gradle build`, `tsc`, `vite build`, `docker compose build`).
- **Phạm vi bài tập:** Chỉ **3 bài tập**: `SQUAT`, `BENCH_PRESS`, `DEADLIFT` với góc quay cố định.
- **Quyền riêng tư & Xử lý media (`BR-02`, `NFR-S05`):** Server **TUYỆT ĐỐI KHÔNG nhận và KHÔNG lưu ảnh/video gốc**, chỉ nhận `keypoints_json` trích xuất từ MediaPipe trên client. PT xem lại động tác qua `SkeletonReplay` 2D.
- **Tách bạch Rule Engine và LLM:** Server tính metric hình học và phát hiện lỗi kỹ thuật bằng **Rule Engine**. LLM **CHỈ** diễn đạt lại kết quả đã tính và parse câu nói tiếng Việt thành JSON — không phán trực tiếp từ ảnh/video.
- **An toàn LLM (`BR-03`, `BR-08`, `NFR-R01`):**
  - Mọi văn bản gửi tới Gemini API phải qua `PiiMaskingService` ẩn danh PII (tên, email, SĐT, địa chỉ).
  - Validate JSON Schema; retry tối đa **2 lần**, sau 2 lần thất bại lưu `PARSE_FAILED` để hội viên tự sửa tay (`PUT /api/v1/workout-logs/{id}`).
  - Có timeout 5 giây & fallback Circuit Breaker.
- **Luồng PT duyệt (`BR-04`):**
  - Có PT (`trainer_id IS NOT NULL`): `PENDING_REVIEW` → `APPROVED` / `REVISED` / `REJECTED`.
  - Chưa có PT (`trainer_id IS NULL`): tự động `AUTO_APPROVED`.
- **Đo độ chính xác AI (`BR-13`, `BR-14`):**
  - Admin bật `in_eval_set = TRUE`; 2–3 PT gắn nhãn ẩn danh (không lộ tên, cân nặng, % mỡ) trên tập mẫu chất lượng (~20–30 video đủ 3 bài & 4 lỗi).
  - Nhãn chuẩn (Ground Truth) theo **Majority Voting** (hòa thì loại rep).
  - Tính **Precision / Recall** riêng cho từng loại lỗi: `SHALLOW_DEPTH ↔ NOT depth_ok`, `KNEE_VALGUS ↔ knee_valgus`, `BACK_ROUNDING ↔ back_rounding`, `ASYMMETRY ↔ asymmetry`. Không dùng `ai_flagged` để tính độ chính xác.
- **Ngoài phạm vi (KHÔNG làm):** Không realtime webcam, không WebSocket, không thanh toán, không email/SMS thật (dùng Mock Logger), không app native, không chẩn đoán y khoa hay dinh dưỡng.
- **Múi giờ (`BR-10`):** Toàn bộ ngày giờ lưu trữ và hiển thị theo **UTC+7**.

## 3. Quy tắc làm việc bắt buộc
1. **Không bịa:** Không tự thêm API, UC, bảng CSDL hay công nghệ ngoài `docs/SRS_v2.0.md`. Muốn thêm phải ghi vào mục "Đề xuất" và hỏi chủ dự án trước.
2. **Sửa tối thiểu:** Chỉ sửa đúng phần được yêu cầu, không viết lại cả file nếu không cần thiết.
3. **Định nghĩa "Xong":** Chỉ báo xong sau khi đã kiểm thử qua, `git commit`, `git push` và kiểm chứng được trên GitHub; luôn báo kèm commit SHA và kết quả `git status`.
4. **Kỷ luật Git:**
   - KHÔNG tự merge vào `main` trừ khi chủ dự án yêu cầu trực tiếp.
   - KHÔNG `git push --force`, KHÔNG xóa nhánh.
   - Mỗi tính năng một nhánh `feat/<UC>-<tên>` (tài liệu dùng `docs/<tên>`, sửa lỗi dùng `fix/<tên>`).
   - Commit message theo **Conventional Commits** (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `refactor:`).
5. **Kỷ luật tài liệu ngoài repo:** KHÔNG sửa Google Sheet hay Google Docs nếu chủ dự án chưa duyệt đề xuất.
6. **Code theo TDD:** Viết test (unit/integration) trước, xác nhận fail, rồi mới viết implementation cho pass.
7. **Quy tắc dừng 3 lần:** Gặp lỗi lặp lại 3 lần thì dừng lại, tóm tắt nguyên nhân gốc và hỏi chủ dự án, không thử mù quáng.
