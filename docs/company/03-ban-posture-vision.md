# Ban 03 — Phân tích Tư thế Ảnh tĩnh (`posture-vision`)

- **Phụ trách chính:** `UC-02` — Chạy MediaPipe Pose trên trình duyệt từ ảnh `FRONT`/`SIDE`, gửi keypoints JSON lên server, Rule Engine tính tỉ lệ vai/hông, tay/thân, đùi/ống chân và phát hiện `FORWARD_HEAD`, `ROUNDED_SHOULDER`, `UNEVEN_SHOULDER`.
- **Liên kết Tổng công ty:** [INDEX.md](./INDEX.md) · **Phụ thuộc:** [Ban 01](./01-ban-platform-db.md), [Ban 02](./02-ban-auth-rbac.md), [Ban 05](./05-ban-ai-agent-workout-log.md) · **SRS:** Mục 5.2, 6.1.

## Thư mục sở hữu
- `backend/src/main/java/com/gymai/modules/posture/`
- `frontend/src/modules/posture/`

## Bảng CSDL & API sở hữu
- **Bảng:** `posture_analyses`.
- **API:** `POST /api/v1/posture/analyze` (Role: `MEMBER`).
- **Ràng buộc cứng:** Server KHÔNG nhận/lưu ảnh, chỉ nhận keypoints JSON.
