export interface EquipmentGuideItem {
  key: string;
  nameVi: string;
  nameEn: string;
  categoryVi: string;
  categoryEn: string;
  shortDescVi: string;
  shortDescEn: string;
  usageGuideVi: string;
  adjustGuideVi: string;
  commonMistakesVi: string;
  safetyNotesVi: string;
}

export const GYMFLOW_EQUIPMENT_CATALOG: EquipmentGuideItem[] = [
  {
    key: "barbell",
    nameVi: "Thanh đòn & giá tạ",
    nameEn: "Barbell & Rack",
    categoryVi: "Tạ tự do",
    categoryEn: "Free Weights",
    shortDescVi: "Thanh dài tiêu chuẩn 20 kg lắp bánh tạ hai đầu cho Squat, Deadlift, Bench Press.",
    shortDescEn: "Standard 20 kg Olympic barbell for Squat, Deadlift, and Bench Press.",
    usageGuideVi: "Đặt thanh đòn ngang xương đòn trên giá đỡ, nắm đối xứng theo vạch khía chuẩn, siết chặt cơ lõi trước khi nhấc tạ.",
    adjustGuideVi: "Chỉnh J-hooks ngang xương đòn; cài thanh chặn an toàn thấp hơn điểm sâu nhất của đùi 3–5 cm.",
    commonMistakesVi: "Quên cài kẹp khóa tạ; đặt giá đỡ quá cao phải nhón chân nhấc tạ; không cài chốt an toàn khi tập nặng.",
    safetyNotesVi: "Luôn khóa bánh tạ hai đầu và sử dụng khung có thanh chặn an toàn hoặc người hỗ trợ khi nâng nặng.",
  },
  {
    key: "dumbbell",
    nameVi: "Tạ đơn",
    nameEn: "Dumbbells",
    categoryVi: "Tạ tự do",
    categoryEn: "Free Weights",
    shortDescVi: "Tạ tay cầm đơn độc lập hai bên, giúp cân bằng lực trái/phải và mở rộng biên độ khớp.",
    shortDescEn: "Independent hand weights for balanced unilateral strength and natural joint path.",
    usageGuideVi: "Cầm chắc chính giữa thanh nắm, giữ cổ tay thẳng; dùng đùi hỗ trợ đưa tạ lên khi nằm ghế.",
    adjustGuideVi: "Chọn mức tạ kiểm soát trọn vẹn 8–12 lần lặp với kỹ thuật chuẩn.",
    commonMistakesVi: "Bẻ gập cổ tay ra sau; vung thân lấy đà; thả rơi tạ tự do xuống sàn từ trên cao.",
    safetyNotesVi: "Kết thúc bài nằm bằng cách đưa tạ về đùi rồi ngồi dậy, trả tạ về giá đúng vị trí.",
  },
  {
    key: "kettlebell",
    nameVi: "Tạ ấm",
    nameEn: "Kettlebell",
    categoryVi: "Tạ tự do",
    categoryEn: "Free Weights",
    shortDescVi: "Tạ đúc hình cầu có quai cầm phía trên, trọng tâm lệch cho các bài vung hông và Goblet Squat.",
    shortDescEn: "Cast-iron bell with top handle for hip-hinge swings and goblet squats.",
    usageGuideVi: "Phát lực chủ yếu từ khớp hông và cơ mông (hip hinge) khi vung tạ, giữ cột sống trung lập.",
    adjustGuideVi: "Chọn trọng lượng phù hợp mục tiêu và lau khô quai tạ trước khi tập.",
    commonMistakesVi: "Gù lưng dưới để kéo tạ; gập gối quá sâu biến bài swing thành squat.",
    safetyNotesVi: "Giữ khoảng trống phía trước tối thiểu 2 mét trước khi thực hiện các bài vung tạ.",
  },
  {
    key: "machine",
    nameVi: "Máy tập khối tạ",
    nameEn: "Selectorized Machines",
    categoryVi: "Máy tập",
    categoryEn: "Machines",
    shortDescVi: "Máy có chốt chọn mức tạ và quỹ đạo cố định, an toàn cho người mới và tập cô lập cơ.",
    shortDescEn: "Pin-loaded fixed-path machines ideal for beginners and targeted muscle isolation.",
    usageGuideVi: "Tựa lưng sát đệm, thực hiện nhịp nhàng cả pha đẩy và pha hạ tạ, không để khối tạ va đập mạnh.",
    adjustGuideVi: "Chỉnh độ cao ghế để trục xoay của máy thẳng hàng với khớp gối, khuỷu hoặc vai.",
    commonMistakesVi: "Cắm chốt tạ lỏng; không chỉnh ghế làm lệch trục khớp; thả khối tạ rơi tự do.",
    safetyNotesVi: "Kiểm tra chốt chọn tạ đã cắm ngập hoàn toàn trước khi bắt đầu hiệp tập.",
  },
  {
    key: "smith-machine",
    nameVi: "Máy Smith",
    nameEn: "Smith Machine",
    categoryVi: "Máy tập",
    categoryEn: "Machines",
    shortDescVi: "Khung thanh đòn trượt cố định trên ray thẳng đứng có móc khóa an toàn ở mọi độ cao.",
    shortDescEn: "Guided vertical rail barbell system with built-in safety hooks at every height.",
    usageGuideVi: "Xoay cổ tay mở móc khóa trước khi hạ tạ; xoay ngược lại để khóa ngàm khi kết thúc.",
    adjustGuideVi: "Cài chốt chặn an toàn hai bên ray trượt thấp hơn biên độ sâu nhất 2–3 cm.",
    commonMistakesVi: "Quên xoay cổ tay khóa ngàm; đặt bàn chân quá thụt về sau gây áp lực lên gối.",
    safetyNotesVi: "Luôn cài chốt chặn an toàn phụ trước khi squat hoặc đẩy ngực nặng một mình.",
  },
  {
    key: "cable",
    nameVi: "Máy kéo cáp",
    nameEn: "Cable Station",
    categoryVi: "Máy kéo cáp",
    categoryEn: "Cables",
    shortDescVi: "Hệ ròng rọc tạo lực căng liên tục ở nhiều góc độ với dây thừng, thanh thẳng và tay đơn.",
    shortDescEn: "Pulley resistance system providing constant tension across multiple angles.",
    usageGuideVi: "Đứng vững chãi, siết cơ lõi chống lại lực kéo của cáp, điều khiển chậm pha trả tạ.",
    adjustGuideVi: "Trượt ròng rọc đúng độ cao và kiểm tra chốt định vị đã ngậm chặt vào lỗ khóa.",
    commonMistakesVi: "Móc carabiner chưa khóa kín; để dây cáp giật ngược thân người khi mỏi.",
    safetyNotesVi: "Không thả tay đột ngột để khối tạ rơi tự do; kiểm tra dây cáp không bị sờn trước khi kéo.",
  },
  {
    key: "pullup-bar",
    nameVi: "Xà đơn",
    nameEn: "Pull-up Bar",
    categoryVi: "Trọng lượng cơ thể",
    categoryEn: "Bodyweight",
    shortDescVi: "Thanh xà ngang cho các bài hít xà lưng xô và treo người nâng chân tập bụng.",
    shortDescEn: "Overhead horizontal bar for pull-ups, chin-ups, and hanging leg raises.",
    usageGuideVi: "Nắm chắc thanh xà, chủ động ghì bả vai xuống trước khi kéo người lên cằm qua xà.",
    adjustGuideVi: "Dùng bục bước chân hoặc dây kháng lực trợ lực nếu chưa kéo được trọn biên độ.",
    commonMistakesVi: "Đu lắc lấy đà; nhún vai rụt cổ; thả rơi người ở pha hạ.",
    safetyNotesVi: "Kiểm tra độ chắc chắn của thanh xà và lau khô tay trước khi treo người.",
  },
  {
    key: "foam-roller",
    nameVi: "Con lăn bọt giãn cơ",
    nameEn: "Foam Roller",
    categoryVi: "Phục hồi & giãn cơ",
    categoryEn: "Recovery & Mobility",
    shortDescVi: "Ống lăn bọt xốp giải phóng mạc cơ (SMR), giảm căng cứng sau tập luyện.",
    shortDescEn: "Self-myofascial release roller to ease muscle tightness and aid post-workout recovery.",
    usageGuideVi: "Đặt vùng cơ lên con lăn, di chuyển chậm 30–60 giây mỗi nhóm cơ và dừng 20 giây ở điểm căng.",
    adjustGuideVi: "Dùng tay hoặc chân còn lại chống sàn để điều tiết lực đè lên vùng cơ.",
    commonMistakesVi: "Lăn trực tiếp lên đốt sống thắt lưng trần hoặc khớp gối; nín thở khi gặp điểm đau.",
    safetyNotesVi: "Chỉ lăn trên phần đệm cơ bắp, tránh tì đè trực tiếp lên khớp xương.",
  },
];
