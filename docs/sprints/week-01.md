# Sprint Tuần 1 (14/12 – 20/12/2026) — Khung dự án, DB 11 bảng & Nền tảng

- **Nhánh Git:** `feat/week1-project-skeleton`
- **Các Ban tham gia:** [Ban 01 — Nền tảng & CSDL](../company/01-ban-platform-db.md) · [Ban 08 — Design System](../company/08-ban-frontend-design-system.md) · Tiếp nối ngay sau: [Ban 02 — Auth & RBAC](../company/02-ban-auth-rbac.md).

## Hạng mục bàn giao Tuần 1 (Đợt 1 — Skeleton & Infra)
1. **Mô hình Công ty (8 Ban liên kết):** `docs/company/INDEX.md` + 8 file Ban + `docs/sprints/week-01.md`.
2. **Backend Spring Boot 3.4 (Gradle, Java 21):**
   - `backend/build.gradle`, `settings.gradle`, Gradle Wrapper.
   - `common/` (`ApiResponse<T>`, `ErrorCode`, `GymAiException`, `GlobalExceptionHandler`, `HealthController`).
   - Flyway `V1__init_schema.sql` đủ **11 bảng chuẩn SRS v2.1** (`users`, `member_profiles`, `trainer_profiles`, `posture_analyses`, `video_analyses`, `rep_results`, `workout_sessions`, `workout_sets`, `progress_alerts`, `video_labels`, `audit_logs`).
   - Bộ test TDD (`ApiResponseTest`, `V1MigrationSchemaTest`, `GymAiApplicationTests`).
3. **Frontend React 18 + TypeScript + Vite:**
   - Design tokens Dark Athletic Sage (`tokens.css`) + `MSG-01..10` (`messages.ts`) + `httpClient.ts`.
   - Cấu trúc thư mục 7 module khớp 8 Ban + trang Landing/Status khởi đầu.
   - Bộ test Vitest (`messages.test.ts`).
4. **DevOps & CI:**
   - `compose.yaml` (dev), `compose.prod.yaml` (VPS 2GB RAM), `.env.example`, `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `.github/workflows/ci.yml`.

## Việc tiếp theo ngay trong Tuần 1 (Đợt 2 — Ban 02 Auth & RBAC)
- Mở nhánh `feat/uc01-auth-jwt` từ nhánh này (sau khi merge hoặc nối tiếp) để giao cho agent tiếp theo implement `UC-01`, `UC-09`, `UC-10`.
