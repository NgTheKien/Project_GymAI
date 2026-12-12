# Ban 08 — Giao diện & Design System (`frontend-ui`)

- **Phụ trách chính:** Chuyển thể chính xác Figma **`2FIjd6H6zyLNcj98Ipqhd2`** (Dark Athletic Sage) thành CSS Design Tokens (`tokens.css`), bộ mã `MSG-01..10`, `httpClient`, và các Shared Components (`Header`, `Sidebar`, `StatusChip`, `PoseOverlay`, `SkeletonReplay`, `ReviewCard`, `SpeechLogInput`, `ProgressChart`, `Toast`, `Modal`).
- **Liên kết Tổng công ty:** [INDEX.md](./INDEX.md) · **SRS:** Mục 2.5 (Site Map), Mục 8 (MSG & Shared Components).

## Thư mục sở hữu
- `frontend/src/shared/` (`theme/`, `api/`, `constants/`, `components/`)

## Quy tắc giao diện bắt buộc (khớp Figma đã chốt)
- Font: `Be Vietnam Pro` (hỗ trợ đầy đủ dấu tiếng Việt).
- Bảng màu Dark Athletic Sage: nền `#1A2219` (`sage-950`), thẻ `#2A3629` (`sage-900`), nút chính `#4B6149` (`sage-700`), nhấn `#C2693E` (Terracotta), chữ chính `#FAFBF4` (`cream-50`), chữ phụ `#C9D6C3` (`sage-200`). Không dùng đen thuần `#000000`.
- Logo thuần chữ **`GymAI`** (không dùng icon).
- Không hiển thị thông tin kỹ thuật dev (`POST /api/...`, `UC-xx`, `BR-xx`) lên UI.
