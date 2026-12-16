# Ban 05 — AI Agent Lv 10 & Nhật ký Tập (`ai-workout-log`)

- **Phụ trách chính:** `UC-04` + lõi `GymAiOrchestrator` (Gemini API via Spring `RestClient`):
  - `PiiMaskingService` (ẩn danh PII trước mọi lần gọi LLM — BR-03)
  - System Prompt phân vai & Prompt Injection Defense
  - Trace Logs & Circuit Breaker / Timeout Guardrails
  - Structured Output JSON + Bean Validation + Retry tối đa 2 lần → `PARSE_FAILED` (BR-08, `MSG-05`)
  - Context Caching cho quy tắc chấm lỗi tĩnh
  - Luồng sửa tay `PUT /api/v1/workout-logs/{id}`
- **Liên kết Tổng công ty:** [INDEX.md](./INDEX.md) · **Phụ thuộc:** [Ban 01](./01-ban-platform-db.md), [Ban 02](./02-ban-auth-rbac.md) · **SRS:** Mục 5.4, BR-03, BR-08, BR-09.

## Thư mục sở hữu
- `backend/src/main/java/com/gymai/modules/ai/`
- `backend/src/main/java/com/gymai/modules/workoutlog/`
- `frontend/src/modules/workoutlog/`

## Bảng CSDL & API sở hữu
- **Bảng:** `workout_sessions`, `workout_sets`.
- **API:** `POST /api/v1/workout-logs`, `PUT /api/v1/workout-logs/{id}`, `GET /api/v1/workout-logs`.
