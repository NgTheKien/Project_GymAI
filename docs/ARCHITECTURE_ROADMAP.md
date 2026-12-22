# GymAI Architecture & Implementation Roadmap (V4 → V10)

## Nguyên tắc bắt buộc
- Phạm vi: tập trung vào tập luyện, phân tích kỹ thuật AI, theo dõi cơ thể, huấn luyện viên (PT) và quản trị hệ thống. **Không** bổ sung thanh toán QR, gói tập hoặc check-in quầy lễ tân.
- Giao diện: spacing bội số `4px / 8px`, viền mảnh `1px solid var(--border-subtle)`, font-weight `400 / 500 / 600`, `transition: 180ms ease-out`, số liệu dùng `tabular-nums`, trợ lý AI luôn thu gọn ở góc.
- Song ngữ: dùng `useLocale()` đồng bộ khóa `gymai.lang` và `gymai_lang`.
- Git: chỉ `git commit` local trên nhánh `feat/member-ui-wip` khi chưa có lệnh đẩy.

## Trạng thái đã hoàn thiện (Full-stack DB + API + UI + Tests)
- **V4**: `member_preferred_slots`, `workout_plan_history` (khung giờ tập ưu tiên & đổi giáo án).
- **V5**: `body_measurements` (BMI chuẩn Châu Á WHO IDI/WPRO, xu hướng cân nặng SVG).
- **V6**: `coaching_notes` (ghi chú kỹ thuật 2 chiều HLV ↔ Hội viên kèm trạng thái tiếp thu).
- **V7**: `workout_templates`, `workout_template_exercises` (giáo án mẫu, gợi ý tăng tạ tự động & đồng hồ nghỉ giữa hiệp).
- **V8**: `daily_readiness` + `GET /api/v1/pt/members/radar` (chỉ số sẵn sàng hằng ngày & radar cảnh báo hội viên).

## Các đợt kế tiếp (Dành cho triển khai tiếp hoặc bàn giao Antigravity)
- **V9 (PT & Admin)**:
  - `GET /api/v1/video/compare?a={id1}&b={id2}`: so sánh kỹ thuật 2 buổi tập song song.
  - Inter-Rater Agreement trên tập gắn nhãn mù (`/pt/labels`).
  - `GET /api/v1/admin/audit-logs`: nối `AdminAuditFilterCard` vào bảng `audit_logs` thật kèm phân trang & xuất CSV UTF-8 BOM.
- **V10 (Admin KB CMS & AI Telemetry)**:
  - CRUD ngưỡng góc khớp & hướng dẫn sửa lỗi trong Kho kiến thức (`/admin/kb`).
  - `V10__ai_telemetry.sql`: bảng `ai_call_logs` theo dõi độ trễ và tỷ lệ fallback mô hình AI.
  - Tách `manualChunks` trong `frontend/vite.config.ts` để giảm bundle chính xuống dưới 500 kB.
