# Ban 08 — Giao diện & Design System (`frontend-ui`)

- **Phụ trách chính:** Chuyển thể chính xác Figma **`2FIjd6H6zyLNcj98Ipqhd2`** (**Obsidian Black × Flame Orange**) thành CSS Design Tokens (`tokens.css`), Shared Component & Layout Styles (`components.css`), bộ mã `MSG-01..10`, `httpClient`, và các Shared Components (`AppShell`, `Button`, `LogoWordmark`, `StatusChip`, `Toast`, cùng các component phân tích & biểu đồ).
- **Liên kết Tổng công ty:** [INDEX.md](./INDEX.md) · **SRS:** Mục 2.5 (Site Map), Mục 8 (MSG & Shared Components).

## Thư mục sở hữu
- `frontend/src/shared/` (`theme/`, `api/`, `constants/`, `components/`)

## Quy tắc giao diện bắt buộc (khớp Figma `2FIjd6H6zyLNcj98Ipqhd2`)
- **Font:** `Be Vietnam Pro` (hỗ trợ đầy đủ dấu tiếng Việt).
- **Bảng màu Obsidian Black × Flame Orange:**
  - **Backgrounds:**
    - `--bg-obsidian`: `#0B0B0D`
    - `--bg-canvas`: `linear-gradient(145deg, #101014 0%, #09090b 100%)`
    - `--bg-surface`: `#141418`
    - `--bg-card`: `linear-gradient(135deg, #1c1c23 0%, #131318 100%)`
    - `--bg-input`: `#1e1e25`
  - **Brand Primary (Flame Orange):**
    - `--brand-orange`: `#ff5a1f`
    - `--brand-orange-light`: `#ff7a3d`
    - `--brand-orange-dark`: `#e0430d`
    - `--btn-primary`: `linear-gradient(180deg, #ff6b2b 0%, #e0430d 100%)`
    - `--shadow-orange`: `0 6px 20px -2px rgba(255, 90, 31, 0.38)`
  - **Borders & Shadows:**
    - `--border-subtle`: `#2e2e38`
    - `--border-accent`: `rgba(255, 90, 31, 0.45)`
    - `--shadow-elevated`: `0 6px 16px rgba(0, 0, 0, 0.45), 0 18px 40px -8px rgba(0, 0, 0, 0.6)`
  - **Typography:**
    - `--text-primary`: `#ffffff`
    - `--text-secondary`: `#a1a1aa`
    - `--text-muted`: `#71717a`
- **Wordmark (`LogoWordmark.tsx`):** Thuần chữ **`Gym`** (`#ffffff`, ExtraBold) + **`AI`** (`#ff5a1f` Flame Orange, ExtraBold), không dùng icon.
- **Navigation & Mobile:** Active Sidebar item dùng nền `rgba(255, 90, 31, 0.16)`, viền `rgba(255, 90, 31, 0.55)`, chữ `#ffffff` in đậm; hỗ trợ thanh điều hướng dưới cùng (Mobile Bottom Navigation Bar) ở `<768px`.
- **Ảnh minh họa chuẩn (`frontend/public/images/`):** `hero-squat.png`, `bench-press.png`, `deadlift.png`, `posture-scan.png`.
- Không hiển thị thông tin kỹ thuật dev (`POST /api/...`, `UC-xx`, `BR-xx`) hoặc số liệu giả lập lên UI.
