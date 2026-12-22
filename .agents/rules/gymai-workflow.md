---
trigger: always_on
description: Nhạc trưởng điều phối skill và quy trình chuẩn cho dự án GymAI.
---

# GymAI Workspace Orchestrator Rule

Mọi lượt làm việc trong dự án `GymAi` PHẢI tuân thủ chuỗi skill & quy tắc dưới đây (đọc `SKILL.md` tương ứng trước khi làm, không bỏ qua):

## 1. Phạm vi cố định (SRS v2.1)
- Nguồn chuẩn: `docs/SRS_v2.0.md` (Phiên bản 2.1). Không tự thêm API, UC, bảng DB hay công nghệ ngoài SRS nếu người dùng chưa duyệt.
- Stack: React 18 + TypeScript + Vite (MediaPipe Pose chạy client-side) | Java 21 + Spring Boot 3 (Gradle, JWT HS256, JPA) | MySQL 8 + Flyway | Docker Compose + Nginx + Cloudflare Tunnel.
- Chỉ 3 bài tập: `SQUAT`, `BENCH_PRESS`, `DEADLIFT`. Server không nhận/lưu ảnh/video gốc; Rule Engine tính metric, LLM chỉ diễn đạt/parse JSON sau khi ẩn danh PII.
- Git: không tự merge `main`, không force-push, không xóa nhánh; báo SHA + `git status` khi xong.

## 2. Chuỗi kích hoạt Skill bắt buộc theo loại việc
- **Tra cứu codebase / kiến trúc:** Dùng `graphify` (`graphify def`, `graphify callers`, `graphify query`, `graphify outline`) trên `graphify-out/graph.json` trước khi grep/đọc mò nhiều file. Sau khi sửa code, chạy `graphify update .`.
- **Lên tính năng / UC mới:** Đọc và áp dụng `brainstorming` hoặc `spec-kit` → `writing-plans` trước khi viết code.
- **Thiết kế & code giao diện (Frontend UI/UX):**
  1. Tra `ui-ux-pro-max` + `web-ui-sections-and-libraries` (kết hợp `frontend-design` / `animate-ui` khi cần chuyển động).
  2. Chạy lượt rà cuối bằng `unslop-ui` để loại bỏ bố cục/chữ/màu kiểu AI chung chung và kiểm tra trực quan desktop + mobile (`390px`).
- **Viết code & sửa lỗi:**
  - Tuân thủ `ponytail` (diff gọn nhất, đủ dùng, không thừa abstraction).
  - Áp dụng `test-driven-development` cho logic mới và `systematic-debugging` khi gặp bug.
  - Bắt buộc qua `verification-before-completion`: chạy thật `./gradlew test` (Java 17/21), `npm test`, `npm run build` rồi mới được báo xong.
- **Trước khi merge hoặc bàn giao mốc tuần:** Chạy `ponytail-review` + `security-audit` để rà lỗi bảo mật, lộ credential, RBAC và nợ kỹ thuật.

## 3. Quy tắc kỹ thuật bất biến (rút ra từ Audit)
- **Không dùng Reflection / `findAll()` trên RAM / `Set.of(a, b)` với giá trị có thể trùng:** Gọi trực tiếp getter trên `User`, dùng `GROUP BY` / `COUNT` / `Pageable` ở Repository, và dùng `LinkedHashSet` khi 2 giá trị có thể trùng nhau (ví dụ `fullName == email` hoặc 2 `memberId`).
- **Mọi API của PT bắt buộc kiểm tra phân công:** Mọi endpoint thao tác theo `memberId` ở tầng `TRAINER` phải xác minh qua `MemberProfileRepository.findByTrainerId(trainerId)` (chống IDOR chéo PT).
- **Đồng bộ biến CSS Dark/Light với `tokens.css`:** Không đặt fallback hex sáng trên `var(--bg-surface | --bg-canvas | --border-subtle | --text-*)`; giữ `font-weight` trong `400/500/600`, `tabular-nums` cho mọi bảng/KPI, không dùng `scale()` hay `box-shadow` nặng. Cấm viết CSS `!important` ghi đè nền/chữ bằng màu cố định làm gãy Dark/Light mode.
- **Bắt buộc song ngữ VI/EN (i18n-first):** Mọi file TSX mới hoặc được sửa PHẢI dùng `useLocale()` (`t(vi, en)`) cho 100% nhãn hiển thị, tiêu đề, placeholder, toast, thông báo lỗi và `aria-label`; không hardcode chuỗi đơn ngôn ngữ và không dùng DOM `MutationObserver` dịch text ngoài React.
