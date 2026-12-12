# Ban 01 — Nền tảng, CSDL & DevOps (`platform-db`)

- **Phụ trách chính:** Khung Spring Boot 3 (Gradle, Java 21), Flyway Migration 11 bảng MySQL 8, chuẩn hóa `ApiResponse<T>` & `GlobalExceptionHandler`, Docker Compose (Dev & Prod VPS 2GB RAM), Nginx, GitHub Actions CI.
- **Liên kết Tổng công ty:** [INDEX.md](./INDEX.md) · **SRS:** Mục 2.2 (11 bảng), Mục 6.2 (HTTP Error Codes), Mục 7 (DevOps).

## Thư mục sở hữu
- `backend/build.gradle`, `backend/settings.gradle`, `backend/Dockerfile`
- `backend/src/main/java/com/gymai/common/`
- `backend/src/main/resources/db/migration/V1__init_schema.sql`
- `compose.yaml`, `compose.prod.yaml`, `.env.example`, `.github/workflows/ci.yml`

## Hợp đồng đầu ra cho các Ban khác
- Mọi Controller của Ban 02–07 **bắt buộc** trả về `ApiResponse<T>` (`success`, `code`, `message`, `data`, `timestamp`).
- Mọi lỗi nghiệp vụ ném `GymAiException(ErrorCode, message)` để `GlobalExceptionHandler` map đúng HTTP status (`400/401/403/404/409/422/429/500/503`).
- 11 bảng DB trong `V1__init_schema.sql` là bất biến trừ khi có migration `V2__...` được duyệt.

## Prompt giao việc nhanh (cho Agent phụ trách Ban 01)
> Đọc `CLAUDE.md`, `docs/company/01-ban-platform-db.md` và Mục 2.2 + 7 của `docs/SRS_v2.0.md`. Làm việc trên nhánh `feat/week1-project-skeleton`, đảm bảo `./gradlew test`, `npm run build`, và `docker compose config` đều pass.
