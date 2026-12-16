# Ban 02 — Xác thực, RBAC & Quản trị (`auth-rbac`)

- **Phụ trách chính:** `UC-01` (Đăng ký, Đăng nhập JWT HS256, Hồ sơ cá nhân), `UC-09` (Phân công PT cho Member), `UC-10` (Khóa/Mở khóa tài khoản).
- **Liên kết Tổng công ty:** [INDEX.md](./INDEX.md) · **Phụ thuộc:** [Ban 01](./01-ban-platform-db.md) · **SRS:** Mục 2.4 (RBAC), 5.1, 5.9, 5.10, 6.1.

## Thư mục sở hữu
- `backend/src/main/java/com/gymai/modules/auth/`
- `backend/src/main/java/com/gymai/modules/user/`
- `backend/src/main/java/com/gymai/modules/admin/`
- `frontend/src/modules/auth/`, `frontend/src/modules/admin/`

## Bảng CSDL & API sở hữu
- **Bảng:** `users`, `member_profiles`, `trainer_profiles`, `audit_logs`.
- **API:** `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/users/me`, `PATCH /api/v1/users/me`, `GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/{id}/status`, `POST /api/v1/admin/assignments`.

## Tiêu chí nghiệm thu (TDD)
- Đăng ký trùng email trả `409 CONFLICT` (`MSG-08`).
- Tài khoản `LOCKED` đăng nhập trả `403 FORBIDDEN` (`MSG-04`).
- Sai mật khẩu trả `401 UNAUTHORIZED` (`MSG-09`).
- Member không truy cập được endpoint `/api/v1/admin/**` (`403`).
