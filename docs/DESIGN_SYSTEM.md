# GymAI Design System — Carbon & Volt Lab

- **Phiên bản:** 1.1 (bổ sung `21st.dev`, `Animate UI Sidebar`, `shadcn/ui` telemetry & 3D Lab)
- **Phạm vi áp dụng:** Frontend GymAI (`React 18 + TypeScript + Vite + Tailwind CSS + Recharts + @mediapipe/pose`)
- **Định vị thẩm mỹ:** **Biomechanical Lab** — phòng lab cơ sinh học tối giản: nền sáng giấy ấm cho không gian làm việc hằng ngày, kết hợp khung tối quang học riêng cho `SkeletonReplay` 2D và phân tích khớp xương.

---

## 1. Năm nguồn cảm hứng & phạm vi học hỏi

| Nguồn tham khảo | Vai trò trong GymAI | Điểm giữ lại | Điểm loại bỏ |
| :--- | :--- | :--- | :--- |
| **Apple** ([Refero](https://styles.refero.design/style/aecac5da-f397-4ddf-b71f-de1efc434cb8)) | Hiệu ứng chuyển & nhịp cuộn | Sticky top nav + sub-nav viền `1px`, chuyển tab/màn mượt, khoảng thở rộng, không đổ bóng card | Không dùng xanh `#0071e3` làm màu chính |
| **Duolingo** ([Refero](https://styles.refero.design/style/7088d695-362b-4e09-b325-fa8136d4f350)) | Onboarding & hướng dẫn người mới | Bố cục đơn cột từng bước (`max-w-3xl`), phẳng tuyệt đối, nút CTA bo `12px` rõ ràng, minh họa 2D phẳng hướng dẫn đặt camera | Không đưa màu cầu vồng/mascot vào Dashboard |
| **Pentagram** ([Refero](https://styles.refero.design/style/86b56f02-57da-48a1-a647-fda9bbdf2c97)) | Trình bày nội dung & số liệu | Kiềm chế với nền vô sắc, tiêu đề gọn (`lh 1.05`), phân cấp bằng khoảng trắng và kích thước chữ | Không bỏ nút bấm hành động trong ứng dụng |
| **Notion** ([Refero](https://styles.refero.design/style/2bf4c61f-de10-4614-ba1b-20c0453bd2a9)) | Thiết kế bảng điều khiển (Workspace) | Nền giấy ấm `#F6F5F3`, card trắng `#FFFFFF` viền `1px solid rgba(20,20,19,0.08)`, bo góc phân cấp, hover `200ms ease` | Không dùng font serif trang trí rườm rà |
| **Framer** ([Refero](https://styles.refero.design/style/242db326-a6f3-482a-b12e-5e7f8af94981)) | Hiệu ứng tương tác & khung tối Lab | Thang nền tối phân bậc (`#0A0A0A` → `#242424`), viền hover `1px`, focus ring sắc nét chỉ dùng ở mép/micro-state | Không áp nền đen toàn bộ app |
| **shadcn/ui** ([Refero](https://styles.refero.design/style/0fd67ec5-7e9c-4ca9-b368-5d9c7388477a)) | Thanh chỉ số đo & công cụ UI | Biểu đồ cột đơn sắc theo độ đậm, Stat Block không hộp thừa, thanh ngưỡng đo, tìm nhanh `⌘K` | Không dùng palette quá lạnh cho nền chính |
| **General Intelligence Co.** ([Refero](https://styles.refero.design/style/34baa524-5d5b-4165-bbab-d01f05e6d6b9)) | Hero ảnh nền nghệ thuật & CTA tinh tế | Ảnh nền studio ánh sáng tự nhiên full-bleed + Frosted Card góc dưới trái (`rounded-3xl`), nút viền mảnh có mũi tên tròn `→` | Không dùng font serif trang trí cho bảng dữ liệu |
| **Animate UI & 21st.dev** ([Animate UI](https://animate-ui.com/docs/primitives/base-ui/sidebar), [21st.dev](https://21st.dev/)) | Sidebar Workspace & thư viện micro-interaction | Sidebar trượt 1 highlight + thu gọn icon `Cmd/Ctrl+B`, `Blur Reveal`, `Segmented Meter`, `Sliding Number`, `Glide Pill Tabs`, `Monotone Shine Border`, `⌘K` | Không dùng hiệu ứng cầu vồng/neon |

---

## 2. Hệ màu (Carbon & Volt Palette)

### 2.1. Bề mặt & chữ (Light Workspace — mặc định toàn app)
| Token | Hex | Mục đích |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F6F5F3` | Nền trang chính (Warm Bone) |
| `--bg-surface` | `#FFFFFF` | Card, bảng, form, sidebar |
| `--bg-subtle` | `#ECEAE5` | Hover row, input nền nhẹ, thanh tiến độ nền |
| `--border-hairline` | `rgba(20, 20, 19, 0.08)` | Viền card, divider bảng, sticky nav |
| `--border-strong` | `rgba(20, 20, 19, 0.18)` | Viền input focus, nút phụ (outlined) |
| `--ink-primary` | `#141413` | Chữ chính, nút Primary (Carbon Black) |
| `--ink-secondary` | `#4A4844` | Chữ phụ, mô tả kỹ thuật |
| `--ink-muted` | `#6E6A65` | Nhãn cột, timestamp (`UTC+7`), placeholder |

### 2.2. Thương hiệu & điểm nhấn (Brand & Lab Accent)
| Token | Hex | Mục đích & quy tắc tương phản |
| :--- | :--- | :--- |
| `--brand-primary` | `#141413` | Nút hành động chính (fill đen, chữ `#FFFFFF`) |
| `--brand-primary-hover` | `#2B2A27` | Hover nút chính |
| `--brand-pine` | `#1B4332` | Nhấn thương hiệu trên **nền sáng** (đạt WCAG AA), active tab text, đường chính biểu đồ 1RM |
| `--brand-pine-soft` | `#E6F2EC` | Nền badge tích cực / highlight nhẹ trên nền sáng |
| `--brand-volt` | `#B8F22C` | Điểm nhấn đặc trưng chỉ dùng trên **nền tối** (`SkeletonReplay`, thanh tiến độ, chấm trạng thái active, highlight nút tối) |
| `--focus-ring` | `#0099FF` | Viền focus bàn phím (`2px` offset `2px`) & trạng thái chọn khớp xương trên canvas tối (học Framer) |

> **Quy tắc cứng WCAG:** Tuyệt đối **không** dùng `--brand-volt` (`#B8F22C`) làm màu chữ hoặc đường kẻ trên nền trắng/giấy ấm; trên nền sáng luôn dùng `--brand-pine` (`#1B4332`) hoặc đặt chữ `#141413` lên nền `#B8F22C`.

### 2.3. Khung Lab tối (Dark Biomechanics Viewport — chỉ cho `SkeletonReplay` 2D)
| Token | Hex | Mục đích |
| :--- | :--- | :--- |
| `--lab-void` | `#0A0A0A` | Nền canvas `SkeletonReplay` 2D |
| `--lab-surface` | `#121212` | Thanh điều khiển video/rep & bảng thông số góc khớp |
| `--lab-elevated` | `#1A1A1A` | Tooltip khớp xương, popover chọn rep |
| `--lab-hover` | `#262626` | Trạng thái hover nút điều khiển trên khung tối |
| `--lab-border` | `rgba(255, 255, 255, 0.12)` | Viền mảnh tách lớp khung Lab |
| `--lab-ink` | `#F5F5F4` | Chữ chính trên khung Lab |

### 2.4. Màu ngữ nghĩa (Semantic — ánh xạ trực tiếp nghiệp vụ SRS)
| Nhóm nghiệp vụ | Trạng thái / Mã SRS | Text / Stroke | Soft Fill (Badge) |
| :--- | :--- | :--- | :--- |
| **Đạt chuẩn** | `APPROVED`, `AUTO_APPROVED`, `depth_ok` | `#15803D` | `#DCFCE7` |
| **Cảnh báo / Chờ duyệt** | `PENDING_REVIEW`, `REVISED`, `ASYMMETRY`, `SHALLOW_DEPTH`, `PARSE_FAILED` | `#B45309` | `#FEF3C7` |
| **Lỗi nặng / Từ chối** | `REJECTED`, `BACK_ROUNDING`, `KNEE_VALGUS`, cảnh báo quá tải | `#B91C1C` | `#FEE2E2` |
| **Thông tin AI / Đang xử lý** | Đang trích xuất MediaPipe / Gemini Structured Output | `#0369A1` | `#E0F2FE` |

---

## 3. Typography

- **Font duy nhất:** `Inter, system-ui, -apple-system, sans-serif` (hiển thị dấu tiếng Việt sạch, ổn định ở mọi kích thước).
- **Số liệu kỹ thuật:** Mọi giá trị `1RM`, cân nặng, reps, góc khớp (`°`), `Precision / Recall / F1` và ngày giờ `UTC+7` bắt buộc bật `font-variant-numeric: tabular-nums`.
- **Kỷ luật độ đậm (Pentagram + Notion):** Chỉ dùng `400` (body), `500` (nhãn/nav/bảng), `600` (tiêu đề/KPI). Tránh `700`/`800` trừ số KPI lớn.

| Cấp độ | Size / Line-height | Weight | Tracking | Dùng cho |
| :--- | :--- | :---: | :---: | :--- |
| **Display / KPI** | `32px–40px / 1.05` | `600` | `-0.025em` | Chỉ số 1RM, điểm Precision/Recall, tiêu đề Onboarding |
| **Page Title** | `24px / 1.2` | `600` | `-0.02em` | Tiêu đề trang (`H1`) |
| **Section Title** | `18px / 1.3` | `600` | `-0.015em` | Tiêu đề khối biểu đồ, danh sách rep, nhận xét AI |
| **Body** | `15px / 1.55` | `400` | `-0.005em` | Nội dung nhật ký, lời khuyên kỹ thuật từ Gemini |
| **UI / Table** | `14px / 1.4` | `500` | `0` | Nút, mục menu, ô bảng dữ liệu |
| **Caption / Pill** | `12px / 1.3` | `500` | `0.02em` | Badge trạng thái, timestamp `UTC+7`, trục biểu đồ |

---

## 4. Spacing, Bo góc & Độ nổi

- **Hệ lưới:** Bội số `4px`. Chiều rộng tối đa nội dung `1280px` (Dashboard), `760px` (Onboarding đơn cột).
- **Khoảng cách chuẩn:** Section gap `32px–48px` (Dashboard) / `64px` (Landing/Báo cáo); Card padding `20px–24px`; Gap giữa các phần tử `8px–12px`.
- **Bo góc phân cấp:**
  - `6px`: nút nhỏ, input, badge vuông.
  - `8px`: card dữ liệu, hàng bảng, mục sidebar.
  - `12px`: nút CTA Onboarding (Duolingo), khung `SkeletonReplay` 2D, modal.
  - `9999px`: status pill (`APPROVED`, `PENDING_REVIEW`, nhãn 4 lỗi kỹ thuật).
- **Độ nổi (Elevation):**
  - Card & bảng: **0 shadow**, phân tách bằng nền `#FFFFFF` trên `#F6F5F3` + viền `1px solid var(--border-hairline)`.
  - Chỉ dùng bóng rất nhẹ (`0 4px 16px rgba(20,20,19,0.08)`) cho dropdown, modal, popover.

---

## 5. Ngân sách chuyển động (Motion & Interaction)

| Loại tương tác | Thời lượng & Easing | Quy tắc |
| :--- | :--- | :--- |
| Hover nút, dòng bảng, viền card (Notion/Framer) | `180ms–200ms ease` | Đổi nền 1 bậc hoặc hiện viền `1px`; không phóng to card |
| Chuyển tab, mở panel chi tiết, chuyển trang (Apple) | `250ms–300ms cubic-bezier(0.22, 1, 0.36, 1)` | Fade + `translateY(6px)` nhẹ |
| Hoàn tất bước Onboarding / chọn bài tập (Duolingo) | `320ms cubic-bezier(0.34, 1.56, 0.64, 1)` | Chỉ dùng ở progress bar & checkmark hoàn thành |
| `SkeletonReplay` 2D & scrub timeline (Framer) | `0ms` khi kéo tay, `120ms ease-out` khi nhảy rep lỗi | Ưu tiên độ chính xác khung hình MediaPipe |
| **Accessibility** | `@media (prefers-reduced-motion: reduce)` | Tắt toàn bộ `translate`/spring, giữ chuyển opacity tức thời |

---

## 6. Quy chuẩn theo nhóm màn hình GymAI (11 UC)

1. **Onboarding & Hướng dẫn góc quay (`UC-01`, `UC-02`, `UC-03`):**
   - Bố cục đơn cột `max-w-2xl` trên nền `#FFFFFF`, thanh tiến độ mỏng màu `#1B4332` / `#B8F22C`.
   - Trước khi chọn ảnh (`FRONT`/`SIDE`) hoặc video (`SQUAT`/`BENCH_PRESS`/`DEADLIFT`), hiển thị card hướng dẫn 2D phẳng góc đặt máy + nút CTA bo `12px` (`#141413` fill) và cam kết quyền riêng tư (`BR-02`: *ảnh/video xử lý trực tiếp trên trình duyệt, không gửi lên server*).
2. **Dashboard & Nhật ký (`UC-04`, `UC-05`, `UC-09`, `UC-10`, `UC-11`):**
   - Sticky top bar (`56px`, viền đáy `1px`) + sidebar gọn (`220px` desktop, drawer trên mobile).
   - `UC-04`: ô nhập câu tiếng Việt nổi bật ở đầu trang; bản ghi `PARSE_FAILED` gắn pill vàng + nút *"Sửa tay"* mở inline form ngay tại dòng.
   - `UC-05` & `UC-11`: biểu đồ 1RM (Recharts) dùng đường chính `#1B4332`, lưới ngang mảnh `rgba(20,20,19,0.06)`, không dùng gradient nặng; 3 loại cảnh báo hiển thị gọn dạng thanh thông báo đầu dashboard.
3. **Khung phân tích `SkeletonReplay` 2D (`UC-03`, `UC-06`, `UC-07`):**
   - Luôn render trong khối nền tối `--lab-void` (`#0A0A0A`, bo `12px`):
     - Xương chuẩn: `#E5E5E5` / `#B8F22C` (điểm khớp đạt chuẩn).
     - Đoạn khớp phạm lỗi (`KNEE_VALGUS`, `BACK_ROUNDING`, `ASYMMETRY`, `SHALLOW_DEPTH`): highlight `#F87171` hoặc `#FBBF24`.
     - Khớp đang hover/inspect: viền `#0099FF`.
   - `UC-07` (Evaluation Set ẩn danh): **ẩn hoàn toàn** tên, cân nặng, % mỡ, kết quả AI trên UI gắn nhãn theo `BR-13`.
4. **Báo cáo kỹ thuật & Độ chính xác AI (`UC-02`, `UC-03`, `UC-08`):**
   - Kiểu Pentagram: KPI `Precision / Recall` tách 4 cột rõ cho 4 lỗi (`SHALLOW_DEPTH`, `KNEE_VALGUS`, `BACK_ROUNDING`, `ASYMMETRY`), khoảng trắng rộng, không dùng biểu đồ tròn 3D hay trang trí thừa.

---

## 7. Tokens sẵn sàng cho Tuần 1 (CSS Variables)

```css
:root {
  /* Light Workspace */
  --bg-canvas: #F6F5F3;
  --bg-surface: #FFFFFF;
  --bg-subtle: #ECEAE5;
  --border-hairline: rgba(20, 20, 19, 0.08);
  --border-strong: rgba(20, 20, 19, 0.18);
  --ink-primary: #141413;
  --ink-secondary: #4A4844;
  --ink-muted: #6E6A65;

  /* Brand & Accent */
  --brand-primary: #141413;
  --brand-primary-hover: #2B2A27;
  --brand-pine: #1B4332;
  --brand-pine-soft: #E6F2EC;
  --brand-volt: #B8F22C;
  --focus-ring: #0099FF;

  /* Dark Biomechanics Lab */
  --lab-void: #0A0A0A;
  --lab-surface: #121212;
  --lab-elevated: #1A1A1A;
  --lab-hover: #262626;
  --lab-border: rgba(255, 255, 255, 0.12);
  --lab-ink: #F5F5F4;

  /* Semantic */
  --status-ok: #15803D;
  --status-ok-bg: #DCFCE7;
  --status-warn: #B45309;
  --status-warn-bg: #FEF3C7;
  --status-err: #B91C1C;
  --status-err-bg: #FEE2E2;
  --status-info: #0369A1;
  --status-info-bg: #E0F2FE;

  /* Radii & Motion */
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-pill: 9999px;
  --ease-ui: 200ms ease;
  --ease-view: 260ms cubic-bezier(0.22, 1, 0.36, 1);
  --ease-spring: 320ms cubic-bezier(0.34, 1.56, 0.64, 1);
  --animate-ui-sidebar-duration: 280ms;
  --animate-ui-sidebar-easing: cubic-bezier(0.77, 0, 0.175, 1);
}
```

---

## 8. Thành phần tương tác nâng cao (`21st.dev`, `Animate UI` & 3D Lab)

### 8.1. Hero & Chuyển Sáng/Tối
- **View Transition Sáng/Tối:** Dùng `document.startViewTransition()` + `clip-path: circle(0px at X Y)` → `circle(R at X Y)` với `(X, Y)` lấy trực tiếp từ `getBoundingClientRect()` của nút toggle (`450ms cubic-bezier(0.22, 1, 0.36, 1)`) để vòng tròn luôn nở đúng tâm nút khi đang cuộn trang.
- **Tương phản Dark mode:** Mọi nút/pill có nền `--brand-volt` (`#B8F22C`) ở Dark mode **bắt buộc dùng chữ `#141413`** (tuyệt đối không để chữ trắng).
- **Hero nghệ thuật (`General Intelligence Co.` + `21st.dev`):** Ảnh nền full-bleed (`min-h-[78vh]`) ánh sáng tự nhiên/studio ấm + Frosted Card (`rounded-3xl`, `backdrop-blur-md`, viền `1px`) neo góc dưới trái; tiêu đề dùng **Blur Reveal** (`21st.dev/@tom_ui/components/blur-reveal`) + CTA viền mảnh có mũi tên tròn `→`.

### 8.2. Thanh chỉ số đo & Micro-interactions (`shadcn/ui` + `21st.dev`)
- **Segmented Meter** (`21st.dev/@noahgdev/components/dashboardcn-segmented-meter`): Thanh đo ngang chia vùng ngưỡng (`Đạt chuẩn` · `Cảnh báo` · `Lỗi kỹ thuật`) kèm marker di chuyển theo scrubber rep `0–100%` và nhãn `tabular-nums` (dùng cho góc khớp ở `#lab` / `UC-03` / `UC-06` và ngưỡng 1RM/Deload ở `UC-05`).
- **Sliding Number** (`21st.dev/@ibelick/components/sliding-number/slider`): Từng chữ số `0–9` trượt dọc cơ học mượt khi kéo thanh tua rep hoặc sửa mức tạ nội tuyến.
- **Glide Pill Tabs & Monotone Shine Border** (`21st.dev/@henriquegpb/components/microkit-glide-pill-tabs`, `@dillionverma/components/shine-border`): Tab chọn bài tập & góc camera 3D có 2 lớp highlight (nền hover đuổi chuột + pill active trượt mượt); viền khung Lab 3D chỉ dùng 1 vệt sáng đơn sắc (trắng/Volt), không dùng cầu vồng.
- **Biểu đồ đơn sắc & Stat Block** (`shadcn/ui`): Cột lịch sử buổi tập dùng dải độ đậm tăng dần (`#E5E5E5` → `#141413` / `#1B4332`); Stat Block không hộp viền thừa (`12px` uppercase `#6E6A65` + số `36–48px` `font-semibold tabular-nums`).

### 8.3. Phòng Lab 3D (`Three.js` / `@react-three/fiber`) & Fallback 2D
- **Ánh sáng & tách khối:** Bổ sung **Rim Light** phía sau + nâng vật liệu khung rack/sàn lên xám graphite (`#2A2A2E` / `#1C1C20`) để nhân vật 3D và thanh tạ không bị chìm vào nền `#0A0A0A`.
- **Fallback 2D:** Preload ảnh nền 2D để không nháy khung xám khi chuyển `3D ↔ 2D`; đặt `user-select: none` cho toàn bộ nhãn SVG góc khớp.
- **Retargeting MediaPipe:** Đọc `poseWorldLandmarks` (33 khớp 3D, giữ nguyên `BR-02` không upload video gốc), lọc jitter bằng EMA / One-Euro Filter trước khi retarget lên xương model `.glb`.

### 8.4. Workspace Sidebar & Tìm nhanh `⌘K` (`Animate UI` + `21st.dev`)
- **Animate UI Sidebar** (`@animate-ui/react/primitives/sidebar` hoặc registry `beui.dev/r/animated-sidebar.json`):
  - Một vệt highlight duy nhất trượt spring (`stiffness: 500, damping: 40`) dùng chung cho mọi nút menu & sub-menu.
  - Thu gọn thành icon rail bằng `Cmd/Ctrl + B` trên 1 đường cong đồng bộ `280ms cubic-bezier(0.77, 0, 0.175, 1)`; chữ nhãn mờ dần `2px` blur trong `140ms` đầu để tránh nháy dấu `...`.
  - Sub-menu bung stagger `33ms`, trượt `8px` từ phải + xóa mờ `4px` blur; lưu `sidebar_state` vào cookie/localStorage; trên mobile chuyển thành Sheet mượt.
- **Command Palette `⌘K`** (`21st.dev/@samitkapoor/components/apple-spotlight`): Tìm nhanh bài tập, màn phân tích, nhật ký và báo cáo bằng bàn phím trong Workspace & `/atlas`.

### 8.5. Lưu ý tương thích Dependency (bắt buộc kiểm tra trước khi cài)
- `Sliding Number` và `Animate UI Sidebar` yêu cầu `motion` (hoặc `framer-motion` `v11+` / `v12+`) và có thể cần `react-use-measure`.
- Nếu nhánh frontend đang dùng bản `framer-motion` cũ hơn, cần **nâng cấp lên `motion`** hoặc **tự thay `react-use-measure` bằng `ResizeObserver` nhẹ** để tránh xung đột peer dependency khi `vite build`.
- Mọi hiệu ứng dịch chuyển/spring/blur reveal đều phải tôn trọng `@media (prefers-reduced-motion: reduce)`.
