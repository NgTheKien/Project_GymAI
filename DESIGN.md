# DESIGN.md — GymAI (Editorial Thể thao Cao cấp)

> **Quy chuẩn thiết kế chính thức và bất biến cho toàn bộ giao diện GymAI.**
> Mọi agent và lập trình viên khi sửa `frontend/` **bắt buộc** đọc và tuân thủ file này. Không tự ý đổi bảng màu hay thêm hiệu ứng ngoài quy chuẩn.

---

## 1. Tinh thần thiết kế: Editorial Thể thao Cao cấp (2027)
- **Trang công khai (`/`, `/login`, `/register`):** Phong cách tạp chí thể thao cao cấp (Nike Editorial × Website 2027). Một ảnh lớn tràn màn hình có chiều sâu ánh sáng, một tiêu đề lớn tĩnh lặng, và một thẻ nổi chứa **kết quả phân tích thật của sản phẩm** (`Squat · 5 rep · Rep 3: gối đổ vào · Chờ PT duyệt`) — không dùng khung chatbot viết sẵn.
- **Khu ứng dụng (`/member/*`, `/pt/*`, `/admin/*`):** Nền **Kem ấm `#FFF0DC`** + thẻ **Trắng `#FFFFFF`**, dịu mắt khi làm việc hằng ngày để số liệu và khung xương nổi bật. Màu Burgundy `#790B13` chỉ dùng cho **nút chính** và **mục menu đang chọn**.

---

## 2. Bảng màu chuẩn & Quy tắc Tương phản (Bắt buộc)

| Vai trò | Token CSS | Mã màu | Mục đích sử dụng |
| :--- | :--- | :---: | :--- |
| **Thương hiệu chính** | `--brand-burgundy` | `#790B13` | Nút chính, logo trên nền sáng, điểm nhấn, đường skeleton trên nền sáng, mục menu active |
| **Burgundy sâu** | `--brand-burgundy-deep` | `#4A060B` | Section tối xen kẽ, Footer |
| **Nền chính (Light/App)** | `--bg-cream` | `#FFF0DC` | Nền trang chính + lớp nhiễu hạt giấy nhẹ (`grain`) |
| **Thẻ bề mặt** | `--bg-white` | `#FFFFFF` | Card, bảng dữ liệu, form nhập liệu |
| **Đen ấm (Chữ & Hero tối)** | `--ink-warm` | `#140B0B` | Chữ chính trên nền kem/trắng, nền Hero tối (KHÔNG dùng `#000000` thuần) |
| **Chữ phụ trên nền sáng** | `--ink-secondary` | `#523E3E` | Mô tả phụ, nhãn bảng |
| **Cảnh báo lỗi tư thế** | `--warn-amber` | `#D98E04` | Cảnh báo lỗi kỹ thuật (gối đổ vào, lưng cong, đầu nhô) kèm icon — **KHÔNG dùng màu đỏ** để tránh trùng nút thương hiệu |
| **Lỗi hệ thống / Xóa** | `--danger-red` | `#D93025` | Lỗi form, lỗi API, hành động khóa tài khoản (khác hẳn burgundy) |
| **Đạt chuẩn / Thành công** | `--success-green` | `#1F7A4C` | Rep đạt chuẩn, đã duyệt |

### Quy tắc tương phản không được vi phạm
1. **Burgundy `#790B13` trên Kem `#FFF0DC`:** ~10:1 (AAA) — an toàn cho chữ, nút, logo.
2. **Kem `#FFF0DC` trên Burgundy `#790B13` / `#4A060B`:** ~10:1 (AAA) — an toàn cho nút chính và section tối.
3. **CẤM đặt chữ Burgundy `#790B13` trên nền Đen ấm `#140B0B`:** Tương phản chỉ ~1.5:1. Trên nền tối **CHỈ dùng chữ Kem `#FFF0DC` hoặc Trắng `#FFFFFF`**; Burgundy trên nền tối chỉ dùng làm mảng nhấn, viền sáng hoặc ánh sáng rim-light.
4. **Không phân biệt trạng thái chỉ bằng màu:** Luôn có icon hoặc chữ đi kèm (chống mù màu).

---

## 3. Logo & Nhận diện
- Wordmark **`GYM AI`** lấy cảm hứng từ phong cách khối chữ đậm cắt bóng âm (negative-space athletic cutout): khối chữ hình học dày kết hợp đường cắt bóng vận động viên / keypoint tinh gọn.
- Hai bản màu chuẩn: **Burgundy `#790B13`** trên nền Kem/Trắng, và **Kem `#FFF0DC`** trên nền Đen ấm `#140B0B` / Burgundy sâu `#4A060B`.

---

## 4. Typography & Số liệu
- **Tiêu đề & Giao diện:** `Be Vietnam Pro` (đầy đủ dấu tiếng Việt; tiêu đề lớn dùng `ExtraBold 800`, tracking âm `-0.03em`).
- **Số liệu kỹ thuật (`kg`, `°`, `rep`, `1RM`, `BMI`, `%`):** Font `monospace` (`ui-monospace, SFMono-Regular, Menlo, monospace`) kèm `font-variant-numeric: tabular-nums` để căn thẳng cột như thiết bị đo.

---

## 5. Nhịp trang & Chuyển động (Ít nhưng đắt)
- Xen kẽ section nền **Kem `#FFF0DC`** (có lớp grain giấy rất nhẹ) với section **Burgundy sâu `#4A060B`** hoặc **Đen ấm `#140B0B`**.
- **Giữ lại 3 hiệu ứng tinh tế:** Thanh kéo Trước/Sau (`BeforeAfterSlider`), đường skeleton mảnh tĩnh/chậm, và phản hồi hover mượt.
- **Bỏ hoàn toàn:** Chữ lấp lánh (shimmer), chấm nhấp nháy liên tục, HUD tự nhảy chữ gây phân tâm.
- **Bắt buộc tôn trọng `@media (prefers-reduced-motion: reduce)`:** Tắt toàn bộ chuyển động khi người dùng bật giảm chuyển động.

---

## 6. Chuẩn Form & Phân quyền (Học từ GymFlow)
- **Đăng nhập:** Có nút hiện/ẩn mật khẩu, cảnh báo `Caps Lock đang bật`, báo lỗi ngay dưới từng ô (`aria-invalid` + tự focus ô lỗi đầu tiên), link `← Trang chủ`, chuyển về trang người dùng định vào (`state.from`), và điều hướng đúng vai trò: `ADMIN → /admin/users`, `TRAINER → /pt/dashboard`, `MEMBER → /member/profile`.
- **Bảo mật demo:** KHÔNG viết cứng mật khẩu demo trong code frontend; nút demo chỉ hiện khi bật biến môi trường `VITE_DEMO_QUICK_LOGIN=true`.
- **Đăng ký:** Có ô `Nhập lại mật khẩu`, thanh đo độ mạnh mật khẩu (`Yếu / Khá / Mạnh`), ràng buộc tối thiểu 8 ký tự gồm chữ hoa + chữ thường + số (khớp BR-11 Backend), kiểm tra `onBlur`, ghi rõ tài khoản tự đăng ký là Hội viên, và khi đăng ký xong chuyển sang `/login` với email điền sẵn + thông báo thành công.

---

## 7. Breakpoints & Bản quyền Tài nguyên
- **Breakpoints chuẩn:** `1440px` (Desktop), `1180px` (Laptop), `900px` (Tablet), `390px` (Mobile — `0` tràn ngang, vùng chạm ≥44px).
- **Ghi nguồn bắt buộc:** Hình giải phẫu cơ trong `frontend/src/shared/components/bodyShapes.ts` được tham khảo từ dự án **GymFlow** (nguồn gốc `react-body-highlighter`, giấy phép **MIT**) — luôn giữ nguyên chú thích giấy phép MIT ở đầu file.
