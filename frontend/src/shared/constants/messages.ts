// SRS v2.1 Section 8.1 — System Message Codes (MSG-01..10)
export const MESSAGES = {
  "MSG-01": "Đã lưu dữ liệu thành công!",
  "MSG-02": "Không thể nhận diện khung xương từ video/ảnh. Vui lòng kiểm tra lại góc quay.",
  "MSG-03": "Cảnh báo: Bạn đã không ghi nhận nhật ký tập luyện trong 7 ngày qua!",
  "MSG-04": "Tài khoản của bạn đã bị khóa. Vui lòng liên hệ Quản trị viên.",
  "MSG-05": "AI không thể parse dữ liệu sau 2 lần thử. Vui lòng chỉnh sửa nhật ký thủ công.",
  "MSG-06": "Đã gửi kết quả phân tích cho PT duyệt thành công.",
  "MSG-07": "Đã cập nhật trạng thái duyệt bài tập.",
  "MSG-08": "Email này đã được sử dụng. Vui lòng chọn email khác.",
  "MSG-09": "Email hoặc mật khẩu không chính xác.",
  "MSG-10": "Đã có kết quả phân tích.",
} as const;

export type MessageCode = keyof typeof MESSAGES;
