import type { WorkoutExerciseCode } from "../workout/workoutApi";

export type MuscleRegionCategory = "UPPER" | "CORE" | "LOWER" | "MOBILITY";

export type MuscleGroupId =
  | "CHEST"
  | "SHOULDERS"
  | "TRICEPS"
  | "BICEPS"
  | "FOREARMS"
  | "TRAPS"
  | "UPPER_BACK"
  | "LATS"
  | "LOWER_BACK"
  | "ABS"
  | "OBLIQUES"
  | "GLUTES"
  | "QUADS"
  | "HAMSTRINGS"
  | "ADDUCTORS"
  | "ABDUCTORS"
  | "CALVES"
  | "HIP_FLEXORS"
  | "IT_BAND"
  | "NECK"
  | "HANDS"
  | "FEET";

export type EquipmentId =
  | "BARBELL_RACK"
  | "DUMBBELL"
  | "BENCH"
  | "CABLE"
  | "MACHINE"
  | "PULLUP_BAR"
  | "DIP_BARS"
  | "EZ_BAR"
  | "WEIGHT_PLATE"
  | "STABILITY_BALL"
  | "FOAM_ROLLER"
  | "MASSAGE_BALL"
  | "BODYWEIGHT";

export type ExerciseDifficulty = "Người mới" | "Trung bình";
export type ExerciseMechanic = "Đa khớp" | "Đơn khớp" | "Linh hoạt" | "Phục hồi";

export interface MuscleGroupMeta {
  id: MuscleGroupId;
  name: string;
  englishName: string;
  category: MuscleRegionCategory;
  categoryLabel: string;
  side: "FRONT" | "BACK" | "BOTH";
  description: string;
}

export interface EquipmentMeta {
  id: EquipmentId;
  name: string;
  nameEn: string;
  description: string;
  descriptionEn: string;
  safetyNote: string;
  safetyNoteEn: string;
  previewImage: string;
}

export interface AtlasExercise {
  id: string;
  name: string;
  englishName: string;
  primaryMuscle: MuscleGroupId;
  secondaryMuscles: MuscleGroupId[];
  equipment: EquipmentId[];
  difficulty: ExerciseDifficulty;
  mechanic: ExerciseMechanic;
  popular?: boolean;
  coreAiExercise?: WorkoutExerciseCode;
  defaultSets: number;
  defaultReps: number;
  defaultWeightKg: number;
  summary: string;
  steps: string[];
  mistakes: string[];
}

export interface TrainingGuideArticle {
  id: string;
  title: string;
  badge: string;
  summary: string;
  highlights: string[];
  sections: Array<{
    heading: string;
    body: string;
  }>;
  routineA: Array<{ exerciseId: string; sets: number; reps: string; weightKg: number }>;
  routineB: Array<{ exerciseId: string; sets: number; reps: string; weightKg: number }>;
}

export const MUSCLE_GROUPS: MuscleGroupMeta[] = [
  // Thân trên (8)
  { id: "CHEST", name: "Ngực", englishName: "Pectorals", category: "UPPER", categoryLabel: "Thân trên", side: "FRONT", description: "Nhóm cơ đẩy ngang phía trước lồng ngực, hoạt động chính trong các bài đẩy tạ và nhún xà." },
  { id: "SHOULDERS", name: "Vai", englishName: "Deltoids", category: "UPPER", categoryLabel: "Thân trên", side: "BOTH", description: "Gồm 3 bó vai trước, vai giữa và vai sau giúp nâng, dang và xoay cánh tay." },
  { id: "TRICEPS", name: "Tay sau", englishName: "Triceps Brachii", category: "UPPER", categoryLabel: "Thân trên", side: "BACK", description: "Chiếm 2/3 khối lượng cánh tay trên, chịu trách nhiệm duỗi khuỷu tay ở cuối pha đẩy." },
  { id: "BICEPS", name: "Tay trước", englishName: "Biceps Brachii", category: "UPPER", categoryLabel: "Thân trên", side: "FRONT", description: "Nhóm cơ gập khuỷu tay và xoay ngửa cẳng tay trong các động tác cuốn và kéo." },
  { id: "FOREARMS", name: "Cẳng tay", englishName: "Forearms & Grip", category: "UPPER", categoryLabel: "Thân trên", side: "BOTH", description: "Quyết định lực nắm thanh đòn khi kéo Deadlift và giữ tạ nặng." },
  { id: "TRAPS", name: "Cơ thang", englishName: "Trapezius", category: "UPPER", categoryLabel: "Thân trên", side: "BACK", description: "Nâng và ổn định đai vai, nâng đỡ thanh đòn khi thực hiện Back Squat." },
  { id: "UPPER_BACK", name: "Lưng trên", englishName: "Rhomboids & Mid-Back", category: "UPPER", categoryLabel: "Thân trên", side: "BACK", description: "Khép hai bả vai, giữ lưng trên thẳng vững trong Deadlift và Bench Press." },
  { id: "LATS", name: "Xô", englishName: "Latissimus Dorsi", category: "UPPER", categoryLabel: "Thân trên", side: "BACK", description: "Mảng cơ rộng nhất vùng lưng, tạo lực kéo dọc và giữ thanh đòn sát thân người." },

  // Cơ lõi (3)
  { id: "LOWER_BACK", name: "Lưng dưới", englishName: "Erector Spinae", category: "CORE", categoryLabel: "Cơ lõi", side: "BACK", description: "Nhóm cơ dựng cột sống giữ lưng trung lập, chống gập cột sống khi nâng tạ." },
  { id: "ABS", name: "Bụng", englishName: "Rectus Abdominis", category: "CORE", categoryLabel: "Cơ lõi", side: "FRONT", description: "Tạo áp lực ổ bụng (bracing) bảo vệ cột sống thắt lưng dưới tải trọng lớn." },
  { id: "OBLIQUES", name: "Liên sườn", englishName: "Obliques", category: "CORE", categoryLabel: "Cơ lõi", side: "FRONT", description: "Chống xoay và chống nghiêng thân người khi giữ thăng bằng." },

  // Thân dưới (6)
  { id: "GLUTES", name: "Mông", englishName: "Gluteus Maximus & Medius", category: "LOWER", categoryLabel: "Thân dưới", side: "BACK", description: "Động cơ duỗi hông mạnh nhất cơ thể, quyết định lực khóa hông ở Squat và Deadlift." },
  { id: "QUADS", name: "Đùi trước", englishName: "Quadriceps", category: "LOWER", categoryLabel: "Thân dưới", side: "FRONT", description: "Nhóm cơ 4 đầu mặt trước đùi, tạo lực duỗi gối khi đứng lên từ đáy Squat." },
  { id: "HAMSTRINGS", name: "Đùi sau", englishName: "Hamstrings", category: "LOWER", categoryLabel: "Thân dưới", side: "BACK", description: "Gập gối và duỗi hông trong các biến thể Deadlift và cuốn đùi sau." },
  { id: "ADDUCTORS", name: "Đùi trong", englishName: "Hip Adductors", category: "LOWER", categoryLabel: "Thân dưới", side: "FRONT", description: "Ổn định khớp hông và hỗ trợ phát lực từ vị trí đáy Squat sâu." },
  { id: "ABDUCTORS", name: "Hông ngoài", englishName: "Hip Abductors", category: "LOWER", categoryLabel: "Thân dưới", side: "BACK", description: "Giữ đầu gối mở đúng trục mũi chân, ngăn ngừa lỗi chụm gối (Knee Valgus)." },
  { id: "CALVES", name: "Bắp chân", englishName: "Gastrocnemius & Soleus", category: "LOWER", categoryLabel: "Thân dưới", side: "BACK", description: "Ổn định cổ chân và bàn chân tiếp xúc mặt sàn khi nâng tạ." },

  // Linh hoạt & phục hồi (5)
  { id: "HIP_FLEXORS", name: "Gập hông", englishName: "Hip Flexors", category: "MOBILITY", categoryLabel: "Linh hoạt & phục hồi", side: "FRONT", description: "Giải tỏa căng cứng vùng hông trước do ngồi nhiều để đạt độ sâu Squat chuẩn." },
  { id: "IT_BAND", name: "Dải chậu chày", englishName: "Iliotibial Band", category: "MOBILITY", categoryLabel: "Linh hoạt & phục hồi", side: "BOTH", description: "Thả lỏng mô mềm mặt ngoài đùi giúp khớp gối chuyển động trơn tru." },
  { id: "NECK", name: "Cổ", englishName: "Cervical Stabilizers", category: "MOBILITY", categoryLabel: "Linh hoạt & phục hồi", side: "BOTH", description: "Giữ trục đầu – cổ thẳng hàng với cột sống, khắc phục lỗi đầu nhô về trước." },
  { id: "HANDS", name: "Bàn tay", englishName: "Intrinsic Hand Muscles", category: "MOBILITY", categoryLabel: "Linh hoạt & phục hồi", side: "FRONT", description: "Phục hồi lòng bàn tay và ngón tay sau các buổi kéo tạ nặng." },
  { id: "FEET", name: "Bàn chân", englishName: "Plantar Fascia & Arch", category: "MOBILITY", categoryLabel: "Linh hoạt & phục hồi", side: "BACK", description: "Cải thiện độ vững vòm bàn chân (tripod foot) khi đứng gánh tạ." },
];

export const EQUIPMENT_LIST: EquipmentMeta[] = [
  {
    id: "BARBELL_RACK",
    name: "Tạ đòn & giá",
    nameEn: "Barbell & Rack",
    description: "Thanh đòn dài kèm giá đỡ, dùng cho các bài tập đa khớp với mức tạ lớn.",
    descriptionEn: "Olympic barbell and power rack built for heavy compound strength lifts.",
    safetyNote: "Đặt chốt bảo hiểm ngang tầm đáy Squat và khóa chặt hai đầu tạ.",
    safetyNoteEn: "Set safety pins at bottom Squat height and lock both barbell collars.",
    previewImage: "/exercise-img/Barbell_Squat/0.jpg",
  },
  {
    id: "DUMBBELL",
    name: "Tạ đơn",
    nameEn: "Dumbbell",
    description: "Tạ cầm tay từng bên, giúp tập cân bằng hai bên và biên độ tự do.",
    descriptionEn: "Independent hand weights for unilateral balance and natural joint paths.",
    safetyNote: "Kiểm soát quỹ đạo từng tay để tránh lệch vai hoặc vặn cổ tay.",
    safetyNoteEn: "Control each arm's path independently to avoid shoulder drift or wrist twist.",
    previewImage: "/exercise-img/Dumbbell_Bench_Press/0.jpg",
  },
  {
    id: "BENCH",
    name: "Ghế tập",
    nameEn: "Weight Bench",
    description: "Ghế phẳng hoặc điều chỉnh độ dốc cho các bài đẩy, cuốn và hỗ trợ.",
    descriptionEn: "Flat or incline bench supporting pressing, rowing, and core stabilization.",
    safetyNote: "Kiểm tra chốt khóa độ dốc ghế và đặt trọn bàn chân trên sàn.",
    safetyNoteEn: "Verify incline locking pins and plant both feet firmly on the floor.",
    previewImage: "/exercise-img/Barbell_Bench_Press_-_Medium_Grip/0.jpg",
  },
  {
    id: "CABLE",
    name: "Máy cáp",
    nameEn: "Cable Pulley",
    description: "Hệ thống ròng rọc tạo lực căng liên tục theo nhiều góc khác nhau.",
    descriptionEn: "Pulley resistance delivering constant tension across multi-angle paths.",
    safetyNote: "Điều chỉnh chiều cao ròng rọc ngang khớp mục tiêu trước khi kéo.",
    safetyNoteEn: "Align pulley height with your target joint line before starting the pull.",
    previewImage: "/exercise-img/Cable_Crossover/0.jpg",
  },
  {
    id: "MACHINE",
    name: "Máy tập",
    nameEn: "Guided Machine",
    description: "Máy tập có quỹ đạo cố định, dễ kiểm soát và phù hợp người mới.",
    descriptionEn: "Fixed-path resistance machines for stable, beginner-friendly loading.",
    safetyNote: "Căn chỉnh trục xoay của máy trùng với trục khớp gối hoặc khuỷu tay.",
    safetyNoteEn: "Match the machine's pivot axis directly with your knee or elbow joint.",
    previewImage: "/exercise-img/Machine_Bench_Press/0.jpg",
  },
  {
    id: "PULLUP_BAR",
    name: "Xà đơn",
    nameEn: "Pull-up Bar",
    description: "Thanh xà treo người cho các bài kéo bằng trọng lượng cơ thể.",
    descriptionEn: "Overhead bar for vertical bodyweight pulling and core hanging work.",
    safetyNote: "Giữ bả vai ghìm xuống, tránh đánh đu người lấy đà.",
    safetyNoteEn: "Depress shoulder blades first and avoid kipping or swinging momentum.",
    previewImage: "/exercise-img/Pullups/0.jpg",
  },
  {
    id: "DIP_BARS",
    name: "Xà kép",
    nameEn: "Dip Bars",
    description: "Hai thanh song song cho các bài nhún tập ngực và tay sau.",
    descriptionEn: "Parallel bars for chest dips, triceps strength, and scapular control.",
    safetyNote: "Hạ người đến góc khuỷu 90° để bảo vệ bao khớp vai trước.",
    safetyNoteEn: "Lower to ~90° elbow flexion to protect the anterior shoulder capsule.",
    previewImage: "/exercise-img/Dips_-_Chest_Version/0.jpg",
  },
  {
    id: "EZ_BAR",
    name: "Đòn EZ",
    nameEn: "EZ Curl Bar",
    description: "Đòn có phần cong giúp cổ tay ở tư thế thoải mái hơn khi cuốn.",
    descriptionEn: "Angled bar reducing wrist strain during biceps and triceps isolation.",
    safetyNote: "Giữ khuỷu tay cố định sát thân, không đung đưa lưng.",
    safetyNoteEn: "Keep elbows anchored near your ribs without leaning back for momentum.",
    previewImage: "/exercise-img/EZ-Bar_Curl/0.jpg",
  },
  {
    id: "WEIGHT_PLATE",
    name: "Bánh tạ",
    nameEn: "Weight Plate",
    description: "Bánh tạ gắn vào đòn hoặc dùng trực tiếp làm vật nặng.",
    descriptionEn: "Free weight plates for barbell loading, grip pinches, and core raises.",
    safetyNote: "Kẹp chắc mép bánh tạ bằng đầu ngón tay, giữ lưng thẳng khi di chuyển.",
    safetyNoteEn: "Grip plate rims securely and keep your spine neutral when lifting.",
    previewImage: "/exercise-img/Plate_Pinch/0.jpg",
  },
  {
    id: "STABILITY_BALL",
    name: "Bóng tập",
    nameEn: "Stability Ball",
    description: "Bóng hơi lớn tạo bề mặt không ổn định để tăng yêu cầu ổn định thân.",
    descriptionEn: "Unstable surface training to challenge trunk stability and balance.",
    safetyNote: "Đặt bóng tựa vào tường phẳng và bơm đủ áp suất tiêu chuẩn.",
    safetyNoteEn: "Keep inflation firm and brace against a flat wall when learning.",
    previewImage: "/exercise-img/Ab_Roller/0.jpg",
  },
  {
    id: "FOAM_ROLLER",
    name: "Con lăn",
    nameEn: "Foam Roller",
    description: "Con lăn xốp dùng để tự thả lỏng mô mềm.",
    descriptionEn: "Self-myofascial release cylinder for post-session tissue recovery.",
    safetyNote: "Lăn chậm trên khối cơ trong 60 giây, tránh đè trực tiếp lên khớp xương.",
    safetyNoteEn: "Roll slowly along muscle bellies for 60s and stay off bony joints.",
    previewImage: "/exercise-img/Hamstring-SMR/0.jpg",
  },
  {
    id: "MASSAGE_BALL",
    name: "Bóng massage",
    nameEn: "Massage Ball",
    description: "Bóng nhỏ cứng để thả lỏng các điểm căng cục bộ.",
    descriptionEn: "Compact firm ball for targeted trigger-point mobility work.",
    safetyNote: "Tăng lực tì từ từ theo ngưỡng chịu đựng thoải mái.",
    safetyNoteEn: "Apply pressure gradually within a comfortable, controlled range.",
    previewImage: "/exercise-img/Calves-SMR/0.jpg",
  },
  {
    id: "BODYWEIGHT",
    name: "Không dụng cụ",
    nameEn: "Bodyweight",
    description: "Tập bằng chính trọng lượng cơ thể, không cần dụng cụ.",
    descriptionEn: "Zero-equipment movement patterns focused on clean tempo and control.",
    safetyNote: "Tập trung vào chất lượng từng nhịp và nhịp thở đều đặn.",
    safetyNoteEn: "Prioritize full range of motion and steady breathing on every rep.",
    previewImage: "/exercise-img/Bodyweight_Squat/0.jpg",
  },
];

export const ATLAS_EXERCISES: AtlasExercise[] = [
  // 1. NGỰC (4)
  {
    id: "barbell-bench-press",
    name: "Đẩy ngực ngang với tạ đòn",
    englishName: "Barbell Bench Press",
    primaryMuscle: "CHEST",
    secondaryMuscles: ["SHOULDERS", "TRICEPS"],
    equipment: ["BARBELL_RACK", "BENCH"],
    difficulty: "Người mới",
    mechanic: "Đa khớp",
    popular: true,
    coreAiExercise: "BENCH_PRESS",
    defaultSets: 3,
    defaultReps: 8,
    defaultWeightKg: 60,
    summary: "Bài đẩy thân trên nền tảng giúp phát triển sức mạnh cơ ngực, vai trước và tay sau.",
    steps: [
      "Nằm trên ghế phẳng, mắt thẳng dưới thanh đòn, hai chân đặt vững xuống sàn.",
      "Khép và ghìm hai bả vai xuống mặt ghế, nắm thanh đòn rộng hơn vai.",
      "Hạ thanh đòn chậm về giữa ngực dưới với góc khuỷu tay mở 45°–65°.",
      "Đẩy thanh đòn thẳng lên vị trí khóa khuỷu mà không nhấc vai khỏi ghế."
    ],
    mistakes: ["Mở khuỷu tay quá rộng 90° gây áp lực lên khớp vai.", "Nảy thanh đòn trên ngực thay vì kiểm soát nhịp hạ."]
  },
  {
    id: "dumbbell-bench-press",
    name: "Đẩy ngực với tạ đơn",
    englishName: "Dumbbell Bench Press",
    primaryMuscle: "CHEST",
    secondaryMuscles: ["SHOULDERS", "TRICEPS"],
    equipment: ["DUMBBELL", "BENCH"],
    difficulty: "Người mới",
    mechanic: "Đa khớp",
    popular: true,
    coreAiExercise: "BENCH_PRESS",
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 20,
    summary: "Tập từng tay độc lập giúp khắc phục lệch sức mạnh hai bên ngực và tăng biên độ chuyển động.",
    steps: [
      "Ngồi trên ghế phẳng đặt hai quả tạ đơn lên đùi rồi ngả người nằm xuống.",
      "Giữ cổ tay thẳng, hạ tạ xuống ngang ngực với khuỷu tay chếch 50°.",
      "Đẩy hai quả tạ lên gần chạm nhau phía trên ngực và siết cơ ngực."
    ],
    mistakes: ["Để hai quả tạ va mạnh vào nhau ở đỉnh nhịp.", "Hạ khuỷu tay quá sâu dưới mặt ghế."]
  },
  {
    id: "incline-dumbbell-press",
    name: "Đẩy ngực trên ghế dốc với tạ đơn",
    englishName: "Incline Dumbbell Press",
    primaryMuscle: "CHEST",
    secondaryMuscles: ["SHOULDERS", "TRICEPS"],
    equipment: ["DUMBBELL", "BENCH"],
    difficulty: "Trung bình",
    mechanic: "Đa khớp",
    coreAiExercise: "BENCH_PRESS",
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 18,
    summary: "Tác động mạnh vào phần ngực trên và bó vai trước trên ghế nghiêng 30°.",
    steps: [
      "Chỉnh độ dốc ghế khoảng 30°–45°, tựa chắc lưng và đầu vào đệm.",
      "Hạ tạ đơn có kiểm soát về hai bên ngực trên.",
      "Đẩy thẳng lên trần nhà, giữ bả vai ép chặt xuống ghế."
    ],
    mistakes: ["Chỉnh ghế dốc quá cao (>60°) biến động tác thành đẩy vai.", "Ưỡn cong thắt lưng quá mức."]
  },
  {
    id: "parallel-bar-dip",
    name: "Nhún xà kép tập ngực",
    englishName: "Parallel Bar Dip",
    primaryMuscle: "CHEST",
    secondaryMuscles: ["TRICEPS", "SHOULDERS"],
    equipment: ["DIP_BARS", "BODYWEIGHT"],
    difficulty: "Trung bình",
    mechanic: "Đa khớp",
    defaultSets: 3,
    defaultReps: 8,
    defaultWeightKg: 0,
    summary: "Bài tập trọng lượng cơ thể hiệu quả cao cho phần ngực dưới và cơ tay sau.",
    steps: [
      "Nắm chắc hai thanh xà kép, chống thẳng tay và hơi đổ thân người về trước 15°.",
      "Hạ người xuống chậm cho tới khi cánh tay song song mặt sàn (góc khuỷu ~90°).",
      "Đẩy mạnh lên vị trí ban đầu, giữ vai ghìm thấp tránh rụt cổ."
    ],
    mistakes: ["Hạ quá sâu khi khớp vai chưa đủ linh hoạt.", "Để vai nhô lên sát tai."]
  },

  // 2. VAI (3)
  {
    id: "overhead-barbell-press",
    name: "Đẩy tạ đòn qua đầu đứng",
    englishName: "Overhead Barbell Press",
    primaryMuscle: "SHOULDERS",
    secondaryMuscles: ["TRICEPS", "UPPER_BACK", "ABS"],
    equipment: ["BARBELL_RACK"],
    difficulty: "Trung bình",
    mechanic: "Đa khớp",
    defaultSets: 3,
    defaultReps: 6,
    defaultWeightKg: 40,
    summary: "Bài đẩy đứng toàn thân phát triển sức mạnh cơ vai trước, vai giữa và khả năng giữ ổn định cơ lõi.",
    steps: [
      "Đặt thanh đòn trên xương đòn, nắm rộng hơn vai, khuỷu tay hơi hướng về trước.",
      "Gồng chặt bụng và mông, đẩy thanh đòn thẳng lên qua đầu.",
      "Khi thanh đòn qua trán, hơi đưa đầu về trước để khóa thanh đòn thẳng trục giữa bàn chân."
    ],
    mistakes: ["Ngả lưng dưới ra sau quá nhiều để đẩy tạ.", "Mở khuỷu tay sang ngang quá rộng."]
  },
  {
    id: "dumbbell-lateral-raise",
    name: "Nâng tạ đơn sang ngang",
    englishName: "Dumbbell Lateral Raise",
    primaryMuscle: "SHOULDERS",
    secondaryMuscles: ["TRAPS"],
    equipment: ["DUMBBELL"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 8,
    summary: "Cô lập bó vai giữa giúp mở rộng bờ vai cân đối.",
    steps: [
      "Đứng thẳng cầm hai quả tạ đơn hai bên hông, khuỷu tay hơi chùng nhẹ.",
      "Nâng hai cánh tay sang ngang theo mặt phẳng xương bả vai tới ngang tầm vai.",
      "Hạ tạ chậm trong 2 giây, không dùng đà lắc hông."
    ],
    mistakes: ["Nhún cầu vai lên quá cao.", "Vung tạ bằng đà thân người."]
  },
  {
    id: "cable-rear-delt-fly",
    name: "Bay vai sau với cáp",
    englishName: "Cable Rear Delt Fly",
    primaryMuscle: "SHOULDERS",
    secondaryMuscles: ["UPPER_BACK"],
    equipment: ["CABLE"],
    difficulty: "Trung bình",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 15,
    defaultWeightKg: 10,
    summary: "Tạo lực căng liên tục lên bó vai sau, cải thiện tư thế vai cuộn về trước.",
    steps: [
      "Đặt hai ròng rọc ngang tầm vai, tay trái nắm dây cáp bên phải và ngược lại.",
      "Giữ khuỷu tay hơi cong cố định, kéo hai tay dang rộng sang ngang về phía sau.",
      "Trở về vị trí bắt đầu có kiểm soát."
    ],
    mistakes: ["Gập duỗi khuỷu tay liên tục biến thành bài kéo tay sau.", "Ngả người ra sau lấy đà."]
  },

  // 3. TAY SAU (3)
  {
    id: "cable-triceps-pushdown",
    name: "Đẩy cáp tập tay sau",
    englishName: "Cable Triceps Pushdown",
    primaryMuscle: "TRICEPS",
    secondaryMuscles: ["SHOULDERS"],
    equipment: ["CABLE"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 20,
    summary: "Bài tập đơn khớp an toàn giúp tăng sức mạnh khóa khuỷu cho Bench Press.",
    steps: [
      "Đứng trước ròng rọc cao, ép chặt hai khuỷu tay sát hai bên sườn.",
      "Đẩy tay cầm xuống cho tới khi thẳng hoàn toàn khuỷu tay và siết cơ tay sau.",
      "Từ từ đưa cẳng tay lên ngang ngực mà không di chuyển cánh tay trên."
    ],
    mistakes: ["Đưa khuỷu tay trôi về trước và sau theo nhịp kéo.", "Đè cả thân người lên tay cầm."]
  },
  {
    id: "overhead-dumbbell-triceps",
    name: "Duỗi tạ đơn qua đầu tập tay sau",
    englishName: "Overhead Dumbbell Triceps Extension",
    primaryMuscle: "TRICEPS",
    secondaryMuscles: ["SHOULDERS"],
    equipment: ["DUMBBELL"],
    difficulty: "Trung bình",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 14,
    summary: "Kéo giãn tối đa đầu dài cơ tam đầu cánh tay ở tư thế giơ tay qua đầu.",
    steps: [
      "Hai tay đỡ một đầu quả tạ đơn đưa thẳng lên qua đầu, gồng chặt bụng.",
      "Gập khuỷu tay hạ tạ ra sau đầu trong khi giữ hai khuỷu tay hướng thẳng lên.",
      "Duỗi thẳng khuỷu tay đưa tạ trở lại vị trí đỉnh."
    ],
    mistakes: ["Bung hai khuỷu tay sang ngang quá rộng.", "Ưỡn võng thắt lưng."]
  },
  {
    id: "close-grip-bench-press",
    name: "Đẩy ngực hẹp tay tập tay sau",
    englishName: "Close-Grip Bench Press",
    primaryMuscle: "TRICEPS",
    secondaryMuscles: ["CHEST", "SHOULDERS"],
    equipment: ["BENCH"],
    difficulty: "Trung bình",
    mechanic: "Đa khớp",
    coreAiExercise: "BENCH_PRESS",
    defaultSets: 3,
    defaultReps: 8,
    defaultWeightKg: 50,
    summary: "Biến thể Bench Press tập trung vào lực đẩy của cơ tay sau ở nửa trên hành trình.",
    steps: [
      "Nằm trên ghế phẳng, nắm thanh đòn rộng bằng vai (không quá sát nhau).",
      "Hạ thanh đòn về ngực dưới với hai khuỷu tay khép dọc theo thân người.",
      "Đẩy mạnh thanh đòn thẳng lên vị trí khóa khuỷu."
    ],
    mistakes: ["Nắm hai tay sát nhau gây đau cổ tay.", "Mở khuỷu tay sang ngang."]
  },

  // 4. TAY TRƯỚC (3)
  {
    id: "standing-barbell-curl",
    name: "Cuốn tạ đòn đứng",
    englishName: "Standing Barbell Curl",
    primaryMuscle: "BICEPS",
    secondaryMuscles: ["FOREARMS"],
    equipment: ["BARBELL_RACK"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 25,
    summary: "Bài tập cơ bản xây dựng khối lượng và sức mạnh cho cơ nhị đầu cánh tay.",
    steps: [
      "Đứng thẳng nắm thanh đòn ngửa lòng bàn tay, rộng bằng vai.",
      "Giữ cố định khuỷu tay bên sườn, cuốn thanh đòn lên ngang vai.",
      "Hạ thanh đòn xuống chậm trong 2 giây tới khi thẳng tay."
    ],
    mistakes: ["Đung đưa lưng dưới để hất tạ lên.", "Đưa khuỷu tay ra phía trước quá nhiều."]
  },
  {
    id: "incline-dumbbell-curl",
    name: "Cuốn tạ đơn trên ghế dốc",
    englishName: "Incline Dumbbell Curl",
    primaryMuscle: "BICEPS",
    secondaryMuscles: ["FOREARMS"],
    equipment: ["DUMBBELL", "BENCH"],
    difficulty: "Trung bình",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 10,
    summary: "Đặt cánh tay sau thân người trên ghế dốc 45° giúp kéo giãn tối đa cơ tay trước.",
    steps: [
      "Ngồi tựa lưng trên ghế dốc 45°, thả lỏng hai cánh tay cầm tạ đơn thẳng xuống sàn.",
      "Cuốn tạ lên mà không đưa khuỷu tay về phía trước.",
      "Hạ tạ chậm về vị trí duỗi thẳng ban đầu."
    ],
    mistakes: ["Nhấc vai rời khỏi tựa ghế.", "Xoay vai về trước khi cuốn."]
  },
  {
    id: "ez-preacher-curl",
    name: "Cuốn đòn EZ trên ghế Scott",
    englishName: "EZ-Bar Preacher Curl",
    primaryMuscle: "BICEPS",
    secondaryMuscles: ["FOREARMS"],
    equipment: ["EZ_BAR", "BENCH"],
    difficulty: "Trung bình",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 22,
    summary: "Tựa mặt sau cánh tay lên đệm ghế Scott giúp loại bỏ hoàn toàn đà vung người.",
    steps: [
      "Đặt nách và mặt sau cánh tay tựa phẳng lên đệm ghế nghiêng.",
      "Nắm phần cong của đòn EZ, cuốn tạ lên tới khi cẳng tay gần thẳng đứng.",
      "Hạ tạ có kiểm soát, giữ lại độ chùng nhẹ ở đáy nhịp."
    ],
    mistakes: ["Thả rơi tạ ở điểm duỗi thẳng gây căng gân khuỷu tay."]
  },

  // 5. CẲNG TAY (3)
  {
    id: "seated-wrist-curl",
    name: "Cuốn cổ tay ngồi với tạ đòn",
    englishName: "Seated Wrist Curl",
    primaryMuscle: "FOREARMS",
    secondaryMuscles: ["HANDS"],
    equipment: ["BARBELL_RACK", "BENCH"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 15,
    defaultWeightKg: 15,
    summary: "Tăng sức bền nhóm cơ gập cổ tay và cải thiện độ chắc khi cầm thanh đòn.",
    steps: [
      "Ngồi trên ghế phẳng, đặt hai cẳng tay lên đùi với cổ tay thò ra ngoài đầu gối.",
      "Nắm thanh đòn ngửa lòng bàn tay, hạ cổ tay xuống rồi cuốn ngược lên cao.",
      "Thực hiện chậm rãi và giữ cẳng tay áp sát đùi."
    ],
    mistakes: ["Nhấc cẳng tay rời khỏi đùi.", "Dùng tạ quá nặng làm giảm biên độ cổ tay."]
  },
  {
    id: "reverse-grip-ez-curl",
    name: "Cuốn đòn EZ cầm ngược",
    englishName: "Reverse-Grip EZ Curl",
    primaryMuscle: "FOREARMS",
    secondaryMuscles: ["BICEPS"],
    equipment: ["EZ_BAR"],
    difficulty: "Trung bình",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 20,
    summary: "Phát triển cơ cánh tay quay (brachioradialis) và mặt ngoài cẳng tay.",
    steps: [
      "Đứng thẳng nắm đòn EZ úp lòng bàn tay xuống, rộng bằng vai.",
      "Giữ khuỷu tay sát thân, cuốn thanh đòn lên ngang ngực.",
      "Hạ xuống có kiểm soát trong 2 giây."
    ],
    mistakes: ["Bẻ gập cổ tay xuống dưới.", "Dùng đà vai và lưng."]
  },
  {
    id: "plate-pinch-carry",
    name: "Kẹp bánh tạ đi bộ",
    englishName: "Plate Pinch Carry",
    primaryMuscle: "FOREARMS",
    secondaryMuscles: ["HANDS", "TRAPS"],
    equipment: ["WEIGHT_PLATE"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 30,
    defaultWeightKg: 10,
    summary: "Rèn luyện lực kẹp ngón tay và sức bền cẳng tay thực chiến cho Deadlift.",
    steps: [
      "Dùng các ngón tay và ngón cái kẹp chặt hai bánh tạ áp lưng vào nhau ở mỗi bên tay.",
      "Đứng thẳng ngực, giữ vai ổn định và bước đi chậm rãi 20–30 mét.",
      "Đặt bánh tạ xuống sàn có kiểm soát khi hết hiệp."
    ],
    mistakes: ["Gù vai hoặc nghiêng người sang một bên khi đi bộ."]
  },

  // 6. CƠ THANG (3)
  {
    id: "barbell-shrug",
    name: "Nhún vai với tạ đòn",
    englishName: "Barbell Shrug",
    primaryMuscle: "TRAPS",
    secondaryMuscles: ["FOREARMS"],
    equipment: ["BARBELL_RACK"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 70,
    summary: "Phát triển cầu vai trên giúp tạo điểm tựa vững chắc cho thanh đòn khi Back Squat.",
    steps: [
      "Đứng thẳng cầm thanh đòn trước đùi, hai tay rộng bằng vai.",
      "Nhún thẳng hai vai lên hướng về phía tai, giữ 1 giây ở đỉnh nhịp.",
      "Hạ vai xuống hoàn toàn để kéo giãn cơ thang."
    ],
    mistakes: ["Xoay tròn khớp vai khi đang giữ tạ nặng.", "Gập khuỷu tay để kéo tạ."]
  },
  {
    id: "dumbbell-shrug",
    name: "Nhún vai với tạ đơn",
    englishName: "Dumbbell Shrug",
    primaryMuscle: "TRAPS",
    secondaryMuscles: ["FOREARMS"],
    equipment: ["DUMBBELL"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 24,
    summary: "Giữ hai quả tạ đơn hai bên hông giúp vai chuyển động tự nhiên theo giải phẫu.",
    steps: [
      "Cầm hai quả tạ đơn thả lỏng hai bên thân người, giữ cột sống thẳng.",
      "Kéo thẳng đỉnh vai lên cao, tránh đưa đầu nhô về trước.",
      "Hạ vai chậm xuống vị trí ban đầu."
    ],
    mistakes: ["Đưa cổ rụt về phía trước khi nhún vai."]
  },
  {
    id: "cable-face-pull",
    name: "Kéo cáp về mặt (Face Pull)",
    englishName: "Face Pull",
    primaryMuscle: "TRAPS",
    secondaryMuscles: ["SHOULDERS", "UPPER_BACK"],
    equipment: ["CABLE"],
    difficulty: "Người mới",
    mechanic: "Đa khớp",
    defaultSets: 3,
    defaultReps: 15,
    defaultWeightKg: 15,
    summary: "Cân bằng sức mạnh lưng trên – vai sau, phòng ngừa chấn thương vai cho người tập đẩy nhiều.",
    steps: [
      "Gắn dây thừng vào ròng rọc ngang tầm mặt, nắm hai đầu dây hướng ngón cái về sau.",
      "Kéo dây về phía trán đồng thời tách rộng hai tay và xoay ngoài khớp vai.",
      "Siết chặt hai bả vai trong 1 giây rồi trả dây về chậm."
    ],
    mistakes: ["Kéo dây thấp xuống ngực thay vì ngang mặt.", "Ngả người ra sau quá nhiều."]
  },

  // 7. LƯNG TRÊN (3)
  {
    id: "seated-cable-row",
    name: "Kéo cáp ngồi",
    englishName: "Seated Cable Row",
    primaryMuscle: "UPPER_BACK",
    secondaryMuscles: ["LATS", "BICEPS"],
    equipment: ["CABLE"],
    difficulty: "Người mới",
    mechanic: "Đa khớp",
    popular: true,
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 45,
    summary: "Bài kéo ngang nền tảng xây dựng độ dày lưng trên và khả năng khép bả vai.",
    steps: [
      "Ngồi thẳng lưng trên máy kéo cáp, đặt bàn chân vững lên bàn đạp, gối hơi chùng.",
      "Kéo tay cầm về vùng bụng dưới đồng thời ép chặt hai bả vai ra sau.",
      "Duỗi tay có kiểm soát về trước mà không gù cong lưng dưới."
    ],
    mistakes: ["Đung đưa thân người quá mạnh ra trước và sau.", "Nhún vai lên cao khi kéo."]
  },
  {
    id: "chest-supported-tbar-row",
    name: "Kéo T-bar tì ngực",
    englishName: "Chest-Supported T-Bar Row",
    primaryMuscle: "UPPER_BACK",
    secondaryMuscles: ["LATS", "BICEPS"],
    equipment: ["MACHINE"],
    difficulty: "Người mới",
    mechanic: "Đa khớp",
    popular: true,
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 35,
    summary: "Tựa ngực lên đệm giúp cô lập nhóm cơ lưng trên mà không gây mỏi lưng dưới.",
    steps: [
      "Nằm sấp tì ngực chắc chắn lên đệm máy, nắm tay cầm thoải mái.",
      "Kéo khuỷu tay về phía sau lưng, ép hai bả vai lại với nhau.",
      "Hạ tạ chậm xuống cho tới khi vai giãn hoàn toàn."
    ],
    mistakes: ["Nhấc ngực rời khỏi đệm máy để giật tạ."]
  },
  {
    id: "bent-over-barbell-row",
    name: "Kéo tạ đòn gập người",
    englishName: "Bent-Over Barbell Row",
    primaryMuscle: "UPPER_BACK",
    secondaryMuscles: ["LATS", "LOWER_BACK", "BICEPS"],
    equipment: ["BARBELL_RACK"],
    difficulty: "Trung bình",
    mechanic: "Đa khớp",
    defaultSets: 3,
    defaultReps: 8,
    defaultWeightKg: 55,
    summary: "Bài kéo đa khớp nặng giúp tăng sức mạnh toàn bộ lưng trên và khả năng gồng cơ lõi.",
    steps: [
      "Đứng rộng bằng hông, đẩy hông ra sau gập thân người khoảng 45°, giữ lưng thẳng.",
      "Kéo thanh đòn về vùng rốn/bụng dưới, giữ khuỷu tay chếch 45° so với thân.",
      "Hạ thanh đòn có kiểm soát, giữ nguyên góc gập thân người."
    ],
    mistakes: ["Cong tròn lưng dưới.", "Đứng thẳng người dậy theo từng nhịp kéo."]
  },

  // 8. XÔ (3)
  {
    id: "lat-pulldown",
    name: "Kéo xà xuống tập xô",
    englishName: "Lat Pulldown",
    primaryMuscle: "LATS",
    secondaryMuscles: ["UPPER_BACK", "BICEPS"],
    equipment: ["CABLE"],
    difficulty: "Người mới",
    mechanic: "Đa khớp",
    popular: true,
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 45,
    summary: "Bài kéo dọc lý tưởng giúp người mới xây dựng sức mạnh cơ xô trước khi hít xà đơn.",
    steps: [
      "Ngồi cố định đùi dưới đệm máy, nắm thanh kéo rộng hơn vai một chút.",
      "Ghìm bả vai xuống rồi kéo thanh đòn về vùng ngực trên, hơi ưỡn ngực.",
      "Trả thanh đòn lên thẳng tay có kiểm soát."
    ],
    mistakes: ["Kéo thanh đòn ra sau gáy.", "Ngả người nằm ngang ra sau để kéo."]
  },
  {
    id: "pull-up",
    name: "Hít xà đơn",
    englishName: "Pull-Up",
    primaryMuscle: "LATS",
    secondaryMuscles: ["UPPER_BACK", "BICEPS", "FOREARMS"],
    equipment: ["PULLUP_BAR"],
    difficulty: "Trung bình",
    mechanic: "Đa khớp",
    defaultSets: 3,
    defaultReps: 6,
    defaultWeightKg: 0,
    summary: "Thước đo sức mạnh kéo thân trên tự nhiên cho cơ xô và lưng trên.",
    steps: [
      "Treo người trên xà đơn với tay nắm úp rộng hơn vai, gồng chặt bụng.",
      "Kéo ngực hướng về thanh xà cho tới khi cằm vượt qua xà.",
      "Hạ người xuống chậm rãi tới khi thẳng khuỷu tay."
    ],
    mistakes: ["Đạp chân lấy đà (kipping).", "Không hạ hết biên độ ở đáy nhịp."]
  },
  {
    id: "straight-arm-cable-pulldown",
    name: "Kéo cáp thẳng tay tập xô",
    englishName: "Straight-Arm Cable Pulldown",
    primaryMuscle: "LATS",
    secondaryMuscles: ["TRICEPS", "ABS"],
    equipment: ["CABLE"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 20,
    summary: "Cô lập cơ xô và luyện cảm giác ghìm thanh đòn sát thân người cho bài Deadlift.",
    steps: [
      "Đứng trước ròng rọc cao, hơi gập hông 20°, giữ khuỷu tay thẳng nhẹ.",
      "Đè thanh cầm theo đường vòng cung xuống chạm đùi trước, siết chặt cơ xô.",
      "Đưa tay trở lại ngang tầm mắt có kiểm soát."
    ],
    mistakes: ["Gập khuỷu tay biến thành bài đẩy tay sau."]
  },

  // 9. LƯNG DƯỚI (1)
  {
    id: "conventional-deadlift",
    name: "Deadlift truyền thống",
    englishName: "Conventional Deadlift",
    primaryMuscle: "LOWER_BACK",
    secondaryMuscles: ["GLUTES", "HAMSTRINGS", "TRAPS", "FOREARMS"],
    equipment: ["BARBELL_RACK"],
    difficulty: "Trung bình",
    mechanic: "Đa khớp",
    popular: true,
    coreAiExercise: "DEADLIFT",
    defaultSets: 3,
    defaultReps: 5,
    defaultWeightKg: 100,
    summary: "Bài kéo toàn thân cốt lõi phát triển sức mạnh lưng dưới, chuỗi cơ sau và lực nắm.",
    steps: [
      "Đứng hai chân rộng bằng hông, thanh đòn nằm ngay trên giữa bàn chân.",
      "Gập hông nắm thanh đòn ngay ngoài ống chân, hạ hông và nâng ngực khóa lưng thẳng.",
      "Hít sâu gồng chặt cơ bụng, kéo căng thanh đòn rồi đạp mạnh chân xuống sàn.",
      "Giữ thanh đòn trượt sát ống chân và đùi tới khi khóa hông thẳng đứng."
    ],
    mistakes: ["Cong lưng dưới (Back Rounding) ngay khi rời sàn.", "Hông nhổm lên quá nhanh trước vai."]
  },

  // 10. BỤNG (3)
  {
    id: "front-plank",
    name: "Plank giữ thẳng thân",
    englishName: "Front Plank",
    primaryMuscle: "ABS",
    secondaryMuscles: ["OBLIQUES", "SHOULDERS"],
    equipment: ["BODYWEIGHT"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 45,
    defaultWeightKg: 0,
    summary: "Luyện sức bền cơ lõi và kỹ thuật gồng bụng giữ cột sống trung lập.",
    steps: [
      "Chống hai cẳng tay vuông góc dưới vai, duỗi thẳng chân tạo đường thẳng từ đầu tới gót.",
      "Siết chặt cơ bụng và cơ mông, thở đều trong 30–60 giây."
    ],
    mistakes: ["Võng thắt lưng xuống sàn hoặc đẩy mông lên quá cao."]
  },
  {
    id: "captains-chair-knee-raise",
    name: "Nâng gối trên xà kép",
    englishName: "Captain's Chair Knee Raise",
    primaryMuscle: "ABS",
    secondaryMuscles: ["HIP_FLEXORS"],
    equipment: ["DIP_BARS"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 0,
    summary: "Tác động mạnh vào vùng cơ bụng dưới thông qua chuyển động cuộn xương chậu.",
    steps: [
      "Tựa lưng chắc vào đệm xà kép, nắm tay cầm và giữ vai ghìm thấp.",
      "Cuộn xương chậu kéo hai đầu gối lên cao về phía ngực.",
      "Hạ chân xuống chậm rãi mà không đung đưa người."
    ],
    mistakes: ["Chỉ gập hông mà không cuộn xương chậu lên."]
  },
  {
    id: "kneeling-cable-crunch",
    name: "Gập bụng quỳ với cáp",
    englishName: "Kneeling Cable Crunch",
    primaryMuscle: "ABS",
    secondaryMuscles: ["OBLIQUES"],
    equipment: ["CABLE"],
    difficulty: "Trung bình",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 15,
    defaultWeightKg: 25,
    summary: "Cho phép tăng tiến mức tạ rõ ràng cho nhóm cơ thẳng bụng.",
    steps: [
      "Quỳ gối trước ròng rọc cao, giữ dây thừng cố định hai bên thái dương.",
      "Gập cột sống cuộn lồng ngực hướng về phía xương mu, thở mạnh ra.",
      "Trở về vị trí ban đầu có kiểm soát, giữ cố định khớp hông."
    ],
    mistakes: ["Ngồi mông ra sau gót chân thay vì gập cột sống."]
  },

  // 11. LIÊN SƯỜN (3)
  {
    id: "kneeling-cable-chop",
    name: "Chặt cáp chéo xuống tư thế quỳ",
    englishName: "Kneeling Cable Chop",
    primaryMuscle: "OBLIQUES",
    secondaryMuscles: ["ABS", "SHOULDERS"],
    equipment: ["CABLE"],
    difficulty: "Trung bình",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 15,
    summary: "Tăng cường khả năng kiểm soát xoay thân và ổn định vùng hông – lưng.",
    steps: [
      "Quỳ một chân vuông góc cạnh máy cáp cao, hai tay nắm tay cầm.",
      "Kéo chéo tay cầm từ trên cao xuống ngang hông đối diện, giữ hông hướng thẳng.",
      "Trả tay về chậm rãi chống lại lực kéo của cáp."
    ],
    mistakes: ["Xoay cả khung chậu theo tay kéo."]
  },
  {
    id: "side-plank",
    name: "Plank nghiêng giữ cơ liên sườn",
    englishName: "Side Plank",
    primaryMuscle: "OBLIQUES",
    secondaryMuscles: ["ABDUCTORS", "ABS"],
    equipment: ["BODYWEIGHT"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 30,
    defaultWeightKg: 0,
    summary: "Khắc phục mất cân bằng cơ lõi hai bên thân người.",
    steps: [
      "Nằm nghiêng chống cẳng tay ngay dưới vai, xếp hai bàn chân chồng lên nhau.",
      "Nâng hông khỏi sàn tạo đường thẳng từ vai tới mắt cá chân và giữ 30 giây mỗi bên."
    ],
    mistakes: ["Đổ vai về trước hoặc để hông xệ xuống sàn."]
  },
  {
    id: "weighted-russian-twist",
    name: "Xoay người với bánh tạ",
    englishName: "Weighted Russian Twist",
    primaryMuscle: "OBLIQUES",
    secondaryMuscles: ["ABS"],
    equipment: ["WEIGHT_PLATE"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 16,
    defaultWeightKg: 5,
    summary: "Rèn luyện sức bền cơ chéo bụng trong biên độ xoay có kiểm soát.",
    steps: [
      "Ngồi trên thảm hơi ngả lưng 45°, giữ lưng thẳng và cầm bánh tạ trước ngực.",
      "Xoay lồng ngực luân phiên sang trái và phải, mắt nhìn theo bánh tạ."
    ],
    mistakes: ["Gù tròn lưng dưới khi xoay người."]
  },

  // 12. MÔNG (3)
  {
    id: "barbell-hip-thrust",
    name: "Đẩy hông với tạ đòn",
    englishName: "Barbell Hip Thrust",
    primaryMuscle: "GLUTES",
    secondaryMuscles: ["HAMSTRINGS", "ABS"],
    equipment: ["BARBELL_RACK", "BENCH"],
    difficulty: "Trung bình",
    mechanic: "Đa khớp",
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 70,
    summary: "Tạo đỉnh lực kích hoạt cơ mông tối đa ở vị trí duỗi hông hoàn toàn.",
    steps: [
      "Tựa phần dưới xương bả vai lên cạnh ghế phẳng, đặt thanh đòn có đệm lên nếp gấp hông.",
      "Đặt hai bàn chân rộng bằng vai sao cho cẳng chân vuông góc mặt sàn ở đỉnh nhịp.",
      "Đạp gót chân đẩy hông lên cao, siết chặt mông và giữ cằm hơi thu về ngực."
    ],
    mistakes: ["Ưỡn võng lưng dưới ở đỉnh nhịp thay vì nghiêng xương chậu sau."]
  },
  {
    id: "glute-bridge",
    name: "Nâng hông trên sàn (Glute Bridge)",
    englishName: "Glute Bridge",
    primaryMuscle: "GLUTES",
    secondaryMuscles: ["HAMSTRINGS", "ABS"],
    equipment: ["BODYWEIGHT"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 15,
    defaultWeightKg: 0,
    summary: "Bài kích hoạt cơ mông lý tưởng trước khi bước vào các hiệp Squat và Deadlift.",
    steps: [
      "Nằm ngửa co gối, hai bàn chân đặt phẳng trên sàn cách mông một gang tay.",
      "Đạp gót chân nâng hông lên thẳng hàng với vai và đầu gối, giữ 2 giây rồi hạ xuống."
    ],
    mistakes: ["Đẩy lực qua mũi chân gây căng đùi trước thay vì mông."]
  },
  {
    id: "machine-glute-kickback",
    name: "Đá hông sau trên máy",
    englishName: "Machine Glute Kickback",
    primaryMuscle: "GLUTES",
    secondaryMuscles: ["HAMSTRINGS"],
    equipment: ["MACHINE"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 25,
    summary: "Cô lập từng bên cơ mông trên quỹ đạo cố định dễ kiểm soát.",
    steps: [
      "Đặt bàn chân lên bàn đạp máy, giữ thân người ổn định và bụng gồng nhẹ.",
      "Đạp thẳng chân ra sau cho tới khi duỗi hết khớp hông rồi thu chân về chậm."
    ],
    mistakes: ["Võng thắt lưng khi đá chân ra sau quá cao."]
  },

  // 13. ĐÙI TRƯỚC (4)
  {
    id: "barbell-back-squat",
    name: "Gánh tạ đòn sau vai (Back Squat)",
    englishName: "Barbell Back Squat",
    primaryMuscle: "QUADS",
    secondaryMuscles: ["GLUTES", "ADDUCTORS", "LOWER_BACK", "ABS"],
    equipment: ["BARBELL_RACK"],
    difficulty: "Người mới",
    mechanic: "Đa khớp",
    popular: true,
    coreAiExercise: "SQUAT",
    defaultSets: 3,
    defaultReps: 5,
    defaultWeightKg: 80,
    summary: "Vua của các bài tập thân dưới, xây dựng sức mạnh toàn diện cho đùi trước, mông và cơ lõi.",
    steps: [
      "Đặt thanh đòn chắc chắn lên cầu vai sau, hai chân đứng rộng bằng vai, mũi chân mở nhẹ 10°.",
      "Hít sâu gồng chặt cơ bụng, đẩy hông ra sau và gập gối hạ người xuống.",
      "Hạ hông đạt độ sâu song song (góc gối ≤ 100°) trong khi giữ lưng trung lập.",
      "Đạp mạnh cả bàn chân đứng lên, chủ động đẩy hai gối theo hướng mũi chân."
    ],
    mistakes: ["Chụm gối vào trong (Knee Valgus) khi đứng lên.", "Hạ chưa đủ độ sâu hoặc nhón gót chân."]
  },
  {
    id: "leg-press",
    name: "Đạp đùi trên máy (Leg Press)",
    englishName: "Leg Press",
    primaryMuscle: "QUADS",
    secondaryMuscles: ["GLUTES", "HAMSTRINGS"],
    equipment: ["MACHINE"],
    difficulty: "Người mới",
    mechanic: "Đa khớp",
    popular: true,
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 90,
    summary: "Phát triển sức mạnh đùi trước với tải trọng lớn mà không đặt áp lực dọc lên cột sống.",
    steps: [
      "Ngồi áp sát lưng và mông vào đệm ghế, đặt hai bàn chân rộng bằng vai giữa bàn đạp.",
      "Mở chốt an toàn, hạ bàn đạp xuống cho tới khi gối gập khoảng 90°.",
      "Đạp mạnh lên nhưng giữ lại độ chùng vi mô ở đầu gối (không khóa cứng khớp)."
    ],
    mistakes: ["Nhấc mông cuộn lưng dưới khỏi đệm ở đáy nhịp.", "Khóa bật thẳng cứng khớp gối ở đỉnh."]
  },
  {
    id: "stability-ball-wall-squat",
    name: "Squat tựa tường với bóng tập",
    englishName: "Stability Ball Wall Squat",
    primaryMuscle: "QUADS",
    secondaryMuscles: ["GLUTES"],
    equipment: ["STABILITY_BALL"],
    difficulty: "Người mới",
    mechanic: "Đa khớp",
    popular: true,
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 0,
    summary: "Giúp người mới làm quen quỹ đạo gập gối và giữ lưng thẳng trước khi tập với thanh đòn.",
    steps: [
      "Đặt bóng tập giữa vùng lưng dưới và bức tường phẳng, bước hai chân về trước một bước.",
      "Lăn bóng hạ người xuống tư thế ngồi vuông góc 90° rồi đạp gót đứng lên."
    ],
    mistakes: ["Đặt bàn chân quá sát tường làm đầu gối vượt xa mũi chân."]
  },
  {
    id: "leg-extension",
    name: "Đá đùi trước trên máy",
    englishName: "Leg Extension",
    primaryMuscle: "QUADS",
    secondaryMuscles: [],
    equipment: ["MACHINE"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 35,
    summary: "Cô lập hoàn toàn 4 đầu cơ đùi trước ở biên độ duỗi gối cuối cùng.",
    steps: [
      "Chỉnh tựa lưng sao cho kheo chân áp sát mép ghế và đệm lăn nằm ngay trên cổ chân.",
      "Duỗi thẳng hai cẳng chân lên ngang tầm ghế, giữ 1 giây rồi hạ xuống chậm."
    ],
    mistakes: ["Đá giật cục bằng đà và thả rơi tạ nhanh."]
  },

  // 14. ĐÙI SAU (4)
  {
    id: "romanian-deadlift",
    name: "Deadlift kiểu Romania (RDL)",
    englishName: "Romanian Deadlift",
    primaryMuscle: "HAMSTRINGS",
    secondaryMuscles: ["GLUTES", "LOWER_BACK"],
    equipment: ["BARBELL_RACK"],
    difficulty: "Trung bình",
    mechanic: "Đa khớp",
    coreAiExercise: "DEADLIFT",
    defaultSets: 3,
    defaultReps: 8,
    defaultWeightKg: 70,
    summary: "Hoàn thiện kỹ thuật bản lề hông (hip hinge) và tăng sức mạnh nhóm cơ đùi sau.",
    steps: [
      "Đứng thẳng cầm thanh đòn trước đùi, đầu gối hơi mở khóa cố định.",
      "Đẩy hông thẳng ra sau, giữ thanh đòn trượt sát đùi và ống chân với lưng thẳng.",
      "Khi đùi sau căng tối đa (ngay dưới gối), siết mông kéo hông trở về đứng thẳng."
    ],
    mistakes: ["Gập cong lưng dưới để hạ thanh đòn xuống thấp hơn."]
  },
  {
    id: "stiff-leg-deadlift",
    name: "Deadlift chân thẳng",
    englishName: "Stiff-Leg Deadlift",
    primaryMuscle: "HAMSTRINGS",
    secondaryMuscles: ["GLUTES", "LOWER_BACK"],
    equipment: ["BARBELL_RACK"],
    difficulty: "Trung bình",
    mechanic: "Đa khớp",
    coreAiExercise: "DEADLIFT",
    defaultSets: 3,
    defaultReps: 8,
    defaultWeightKg: 65,
    summary: "Kéo giãn sâu nhóm cơ đùi sau từ mặt sàn với góc gối mở rộng.",
    steps: [
      "Đứng hai chân rộng bằng hông, giữ gối thẳng tự nhiên (không khóa cứng).",
      "Gập hông nắm thanh đòn với lưng thẳng trung lập, kéo tạ lên sát ống chân."
    ],
    mistakes: ["Cong gù cột sống thắt lưng."]
  },
  {
    id: "seated-leg-curl",
    name: "Cuốn đùi sau ngồi",
    englishName: "Seated Leg Curl",
    primaryMuscle: "HAMSTRINGS",
    secondaryMuscles: ["CALVES"],
    equipment: ["MACHINE"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 35,
    summary: "Tác động hiệu quả lên cơ đùi sau ở tư thế khớp hông đang gập.",
    steps: [
      "Chỉnh đệm đùi cố định chắc chắn trên đầu gối, gót chân đặt trên đệm lăn.",
      "Gập cẳng chân kéo đệm lăn hết biên độ về phía dưới ghế rồi trả về chậm."
    ],
    mistakes: ["Nhấc mông rời khỏi mặt ghế khi cuốn."]
  },
  {
    id: "stability-ball-leg-curl",
    name: "Cuốn đùi sau với bóng tập",
    englishName: "Stability Ball Leg Curl",
    primaryMuscle: "HAMSTRINGS",
    secondaryMuscles: ["GLUTES", "ABS"],
    equipment: ["STABILITY_BALL"],
    difficulty: "Người mới",
    mechanic: "Đa khớp",
    defaultSets: 3,
    defaultReps: 12,
    defaultWeightKg: 0,
    summary: "Kết hợp giữ thăng bằng hông và gập gối trên bóng tập.",
    steps: [
      "Nằm ngửa đặt hai gót chân lên đỉnh bóng tập, nâng hông thẳng hàng với thân.",
      "Dùng cơ đùi sau kéo bóng lăn về gần mông rồi duỗi thẳng chân trở lại."
    ],
    mistakes: ["Để hông chạm xuống sàn giữa chừng."]
  },

  // 15. ĐÙI TRONG (3)
  {
    id: "sumo-barbell-squat",
    name: "Sumo Squat với tạ đòn",
    englishName: "Sumo Barbell Squat",
    primaryMuscle: "ADDUCTORS",
    secondaryMuscles: ["QUADS", "GLUTES"],
    equipment: ["BARBELL_RACK"],
    difficulty: "Trung bình",
    mechanic: "Đa khớp",
    coreAiExercise: "SQUAT",
    defaultSets: 3,
    defaultReps: 8,
    defaultWeightKg: 70,
    summary: "Thế đứng rộng chân mở mũi 30° tăng cường huy động nhóm cơ đùi trong và cơ mông.",
    steps: [
      "Đứng rộng hơn vai 1,5 lần, mũi chân xoay chéo ra ngoài 30°.",
      "Hạ hông thẳng xuống giữa hai chân, chủ động đẩy hai gối mở rộng theo hướng mũi chân."
    ],
    mistakes: ["Để đầu gối đổ sụp vào trong so với bàn chân."]
  },
  {
    id: "machine-hip-adduction",
    name: "Ép đùi trong trên máy",
    englishName: "Machine Hip Adduction",
    primaryMuscle: "ADDUCTORS",
    secondaryMuscles: [],
    equipment: ["MACHINE"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 15,
    defaultWeightKg: 30,
    summary: "Cô lập nhóm cơ khép đùi giúp tăng lực đẩy từ đáy Squat.",
    steps: [
      "Ngồi tựa lưng thẳng, đặt mặt trong đùi áp vào hai đệm máy.",
      "Ép hai đùi khép sát vào nhau, giữ 1 giây rồi mở ra từ từ."
    ],
    mistakes: ["Mở chân quá nhanh theo lực kéo của tạ."]
  },
  {
    id: "copenhagen-plank",
    name: "Plank nghiêng kẹp đùi trong (Copenhagen)",
    englishName: "Copenhagen Plank",
    primaryMuscle: "ADDUCTORS",
    secondaryMuscles: ["OBLIQUES", "ABS"],
    equipment: ["BODYWEIGHT"],
    difficulty: "Trung bình",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 20,
    defaultWeightKg: 0,
    summary: "Tăng sức bền nhóm cơ đùi trong và cơ liên sườn không cần máy tập.",
    steps: [
      "Nằm nghiêng chống cẳng tay, đặt chân trên lên ghế thấp và giữ thân người thẳng.",
      "Nâng chân dưới lên chạm nhẹ vào chân trên, giữ 20 giây mỗi bên."
    ],
    mistakes: ["Xoay hông hoặc võng lưng."]
  },

  // 16. HÔNG NGOÀI (1)
  {
    id: "machine-hip-abduction",
    name: "Dạng hông ngoài trên máy",
    englishName: "Machine Hip Abduction",
    primaryMuscle: "ABDUCTORS",
    secondaryMuscles: ["GLUTES"],
    equipment: ["MACHINE"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 15,
    defaultWeightKg: 35,
    summary: "Tăng cường cơ mông nhỡ giúp chống lỗi chụm gối (Knee Valgus) khi Squat.",
    steps: [
      "Ngồi thẳng trên máy, đặt mặt ngoài hai đùi áp vào đệm.",
      "Đẩy mở rộng hai đùi sang hai bên, giữ 1 giây rồi khép lại chậm."
    ],
    mistakes: ["Nhổm người về trước để lấy đà mở chân."]
  },

  // 17. BẮP CHÂN (3)
  {
    id: "standing-calf-raise",
    name: "Nhón bắp chân đứng trên máy",
    englishName: "Standing Calf Raise",
    primaryMuscle: "CALVES",
    secondaryMuscles: ["FEET"],
    equipment: ["MACHINE"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 15,
    defaultWeightKg: 50,
    summary: "Tác động chủ yếu vào cơ bụng chân (gastrocnemius) ở tư thế gối duỗi thẳng.",
    steps: [
      "Đặt mũi bàn chân lên bục máy, hạ gót chân sâu xuống dưới để kéo giãn bắp chân.",
      "Nhón gót lên cao tối đa, giữ 1 giây rồi hạ xuống chậm."
    ],
    mistakes: ["Nhún bật nhanh không dừng ở đáy và đỉnh."]
  },
  {
    id: "seated-calf-raise",
    name: "Nhón bắp chân ngồi",
    englishName: "Seated Calf Raise",
    primaryMuscle: "CALVES",
    secondaryMuscles: ["FEET"],
    equipment: ["MACHINE"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 15,
    defaultWeightKg: 30,
    summary: "Cô lập cơ dép (soleus) giúp tăng độ linh hoạt và vững chắc cho cổ chân khi Squat.",
    steps: [
      "Ngồi đặt đệm máy ngay trên đầu gối, mũi chân đặt trên bục.",
      "Hạ gót chân sâu rồi đẩy nhón lên cao hết biên độ."
    ],
    mistakes: ["Cắt ngắn biên độ chuyển động."]
  },
  {
    id: "single-leg-calf-raise",
    name: "Nhón bắp chân một chân",
    englishName: "Single-Leg Bodyweight Calf Raise",
    primaryMuscle: "CALVES",
    secondaryMuscles: ["FEET"],
    equipment: ["BODYWEIGHT"],
    difficulty: "Người mới",
    mechanic: "Đơn khớp",
    defaultSets: 3,
    defaultReps: 15,
    defaultWeightKg: 0,
    summary: "Cân bằng sức mạnh cổ chân hai bên bằng trọng lượng cơ thể.",
    steps: [
      "Đứng một chân trên mép bậc thềm, tay vịn nhẹ giữ thăng bằng.",
      "Hạ gót sâu rồi nhón lên cao hết mức, đổi chân sau mỗi hiệp."
    ],
    mistakes: ["Lật cổ chân ra mép ngoài bàn chân."]
  },

  // 18. GẬP HÔNG (3)
  {
    id: "kneeling-hip-flexor-stretch",
    name: "Giãn cơ gập hông tư thế quỳ tấn",
    englishName: "Kneeling Hip Flexor Stretch",
    primaryMuscle: "HIP_FLEXORS",
    secondaryMuscles: ["QUADS"],
    equipment: ["BODYWEIGHT", "FOAM_ROLLER"],
    difficulty: "Người mới",
    mechanic: "Linh hoạt",
    defaultSets: 2,
    defaultReps: 30,
    defaultWeightKg: 0,
    summary: "Mở rộng biên độ duỗi hông trước khi tập Squat và Deadlift.",
    steps: [
      "Quỳ một gối trên thảm, chân còn lại bước vuông góc phía trước.",
      "Siết cơ mông bên chân quỳ và đẩy nhẹ hông về trước tới khi căng mặt trước hông."
    ],
    mistakes: ["Ưỡn cong thắt lưng thay vì nghiêng xương chậu sau."]
  },
  {
    id: "hanging-leg-raise",
    name: "Nâng chân thẳng treo người",
    englishName: "Hanging Straight-Leg Raise",
    primaryMuscle: "HIP_FLEXORS",
    secondaryMuscles: ["ABS", "FOREARMS"],
    equipment: ["BODYWEIGHT"],
    difficulty: "Trung bình",
    mechanic: "Đa khớp",
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 0,
    summary: "Tăng sức mạnh nhóm cơ gập hông và cơ bụng dưới đồng thời.",
    steps: [
      "Treo người ổn định, giữ hai chân thẳng khép sát.",
      "Nâng hai chân thẳng lên ngang hông rồi hạ xuống có kiểm soát."
    ],
    mistakes: ["Vung người ra sau lấy đà."]
  },
  {
    id: "stability-ball-pike",
    name: "Kéo hông chữ V trên bóng tập",
    englishName: "Stability Ball Pike",
    primaryMuscle: "HIP_FLEXORS",
    secondaryMuscles: ["ABS", "SHOULDERS"],
    equipment: ["STABILITY_BALL"],
    difficulty: "Trung bình",
    mechanic: "Đa khớp",
    defaultSets: 3,
    defaultReps: 10,
    defaultWeightKg: 0,
    summary: "Kết hợp sức mạnh gập hông và khả năng giữ ổn định vai – cơ lõi.",
    steps: [
      "Chống thẳng hai tay ở tư thế hít đất với mu bàn chân đặt trên bóng tập.",
      "Giữ thẳng gối, kéo hông thẳng lên cao tạo hình chữ V ngược rồi hạ về phẳng."
    ],
    mistakes: ["Gập đầu gối hoặc võng lưng khi trả về tư thế Plank."]
  },

  // 19. DẢI CHẬU CHÀY (1)
  {
    id: "it-band-foam-roll",
    name: "Lăn giãn mặt ngoài đùi với con lăn",
    englishName: "IT Band & Outer Thigh Foam Roll",
    primaryMuscle: "IT_BAND",
    secondaryMuscles: ["QUADS", "ABDUCTORS"],
    equipment: ["FOAM_ROLLER"],
    difficulty: "Người mới",
    mechanic: "Phục hồi",
    defaultSets: 2,
    defaultReps: 60,
    defaultWeightKg: 0,
    summary: "Giải tỏa căng cứng mô mềm mặt ngoài đùi sau các buổi Squat nặng.",
    steps: [
      "Nằm nghiêng đặt mặt ngoài đùi lên con lăn xốp, chống cẳng tay điều chỉnh lực tì.",
      "Lăn chậm từ dưới khớp hông tới trên đầu gối trong 60 giây mỗi bên."
    ],
    mistakes: ["Lăn trực tiếp lên khớp gối hoặc xương hông."]
  },

  // 20. CỔ (1)
  {
    id: "chin-tuck-neck-reset",
    name: "Thu cằm cân chỉnh trục cổ",
    englishName: "Chin Tuck & Cervical Alignment",
    primaryMuscle: "NECK",
    secondaryMuscles: ["UPPER_BACK"],
    equipment: ["BODYWEIGHT"],
    difficulty: "Người mới",
    mechanic: "Phục hồi",
    defaultSets: 2,
    defaultReps: 12,
    defaultWeightKg: 0,
    summary: "Khắc phục tư thế đầu nhô về trước (Forward Head) được phát hiện trong kiểm tra tư thế SIDE.",
    steps: [
      "Đứng thẳng lưng tựa nhẹ vào tường, mắt nhìn thẳng ngang tầm.",
      "Trượt cằm ngang về phía sau như tạo cằm đôi, giữ 3 giây rồi thả lỏng."
    ],
    mistakes: ["Cúi gập đầu xuống ngực thay vì trượt ngang về sau."]
  },

  // 21. BÀN TAY (1)
  {
    id: "massage-ball-palm-release",
    name: "Thả lỏng lòng bàn tay với bóng massage",
    englishName: "Massage Ball Palm & Forearm Release",
    primaryMuscle: "HANDS",
    secondaryMuscles: ["FOREARMS"],
    equipment: ["MASSAGE_BALL"],
    difficulty: "Người mới",
    mechanic: "Phục hồi",
    defaultSets: 2,
    defaultReps: 45,
    defaultWeightKg: 0,
    summary: "Giảm căng cứng gân gấp ngón tay sau các buổi Deadlift và kéo tạ nặng.",
    steps: [
      "Đặt bóng massage lên mặt bàn hoặc đùi, tì lòng bàn tay lên bóng và xoay tròn chậm 45 giây mỗi tay."
    ],
    mistakes: ["Ấn lực quá mạnh gây tê ngón tay."]
  },

  // 22. BÀN CHÂN (1)
  {
    id: "plantar-massage-ball-roll",
    name: "Lăn lòng bàn chân với bóng massage",
    englishName: "Plantar Fascia Massage Ball Roll",
    primaryMuscle: "FEET",
    secondaryMuscles: ["CALVES"],
    equipment: ["MASSAGE_BALL"],
    difficulty: "Người mới",
    mechanic: "Phục hồi",
    defaultSets: 2,
    defaultReps: 45,
    defaultWeightKg: 0,
    summary: "Cải thiện độ linh hoạt gan bàn chân giúp bám sàn vững chắc khi Squat.",
    steps: [
      "Đứng thẳng đặt lòng bàn chân lên bóng massage, lăn chậm từ gót tới ức bàn chân trong 45 giây."
    ],
    mistakes: ["Đè toàn bộ trọng lượng cơ thể lên bóng cứng."]
  }
];

export const TRAINING_GUIDES: TrainingGuideArticle[] = [
  {
    id: "beginner-3-days",
    title: "Lịch tập gym 3 buổi/tuần cho người mới bắt đầu",
    badge: "Lộ trình nền tảng · A/B xen kẽ",
    summary: "Hai buổi toàn thân A/B xen kẽ, số hiệp, số lần, cách chọn mức tạ và cách tăng tiến. Lưu được trực tiếp vào lịch tập.",
    highlights: [
      "Tần suất 3 buổi/tuần (Thứ 2 – Thứ 4 – Thứ 6), nghỉ ít nhất 48 giờ giữa hai buổi.",
      "Mỗi buổi gồm 3–4 bài đa khớp nền tảng, thực hiện 3 hiệp × 8–10 lần ở mức RPE 7.",
      "Tăng thêm 2,5 kg khi hoàn thành đủ số lần mục tiêu với kỹ thuật chuẩn 100%."
    ],
    sections: [
      {
        heading: "1. Nguyên tắc luân phiên Buổi A và Buổi B",
        body: "Tuần 1 tập A – B – A, tuần 2 chuyển sang B – A – B. Cách sắp xếp này giúp kích thích đồng đều cả thân trên, thân dưới và cơ lõi mà vẫn đảm bảo thời gian phục hồi cho người mới."
      },
      {
        heading: "2. Cách chọn mức tạ khởi điểm an toàn",
        body: "Chọn mức tạ khoảng 60–65% 1RM (bạn có thể tính nhanh tại mục Tính 1RM trên trang chủ) sao cho kết thúc mỗi hiệp vẫn còn dư sức thực hiện thêm 2–3 nhịp chuẩn kỹ thuật (RPE 7)."
      }
    ],
    routineA: [
      { exerciseId: "barbell-back-squat", sets: 3, reps: "8 lần", weightKg: 50 },
      { exerciseId: "barbell-bench-press", sets: 3, reps: "8 lần", weightKg: 40 },
      { exerciseId: "seated-cable-row", sets: 3, reps: "10 lần", weightKg: 35 },
      { exerciseId: "front-plank", sets: 3, reps: "45 giây", weightKg: 0 },
    ],
    routineB: [
      { exerciseId: "conventional-deadlift", sets: 3, reps: "5 lần", weightKg: 70 },
      { exerciseId: "overhead-barbell-press", sets: 3, reps: "8 lần", weightKg: 30 },
      { exerciseId: "lat-pulldown", sets: 3, reps: "10 lần", weightKg: 35 },
      { exerciseId: "glute-bridge", sets: 3, reps: "15 lần", weightKg: 0 },
    ]
  },
  {
    id: "chest-guide",
    title: "Bài tập ngực: tạ đơn, tạ đòn và xà kép",
    badge: "Chuyên đề Thân trên",
    summary: "Các bài tập ngực phổ biến trong phòng gym: đẩy ngực tạ đơn, đẩy ngực ghế dốc, nhún xà kép. Cách chọn bài theo trình độ và lỗi thường gặp.",
    highlights: [
      "Luôn ép chặt hai bả vai xuống mặt ghế trước khi nhấc thanh đòn khỏi giá.",
      "Giữ góc khuỷu tay mở 45°–65° so với thân người để bảo vệ khớp vai.",
      "Kết hợp đẩy ngang (tạ đòn/tạ đơn) với đẩy ghế dốc 30° và nhún xà kép."
    ],
    sections: [
      {
        heading: "1. Khi nào nên chọn tạ đòn vs tạ đơn?",
        body: "Tạ đòn (Barbell Bench Press) tối ưu để tăng tiến mức tạ nặng và theo dõi 1RM. Tạ đơn (Dumbbell Bench Press) lý tưởng để sửa lệch hai bên tay và tăng biên độ kéo giãn cơ ngực."
      },
      {
        heading: "2. Lỗi sai phổ biến nhất khi tập ngực",
        body: "Mở khuỷu tay ngang 90° và nhấc bả vai khỏi ghế khi đẩy lên là hai nguyên nhân hàng đầu gây đau vai trước. Hãy quay video ngang thân người để GymAI kiểm tra góc khuỷu tay."
      }
    ],
    routineA: [
      { exerciseId: "barbell-bench-press", sets: 3, reps: "8 lần", weightKg: 60 },
      { exerciseId: "incline-dumbbell-press", sets: 3, reps: "10 lần", weightKg: 18 },
      { exerciseId: "parallel-bar-dip", sets: 3, reps: "8 lần", weightKg: 0 },
    ],
    routineB: [
      { exerciseId: "dumbbell-bench-press", sets: 3, reps: "10 lần", weightKg: 20 },
      { exerciseId: "close-grip-bench-press", sets: 3, reps: "8 lần", weightKg: 50 },
      { exerciseId: "cable-triceps-pushdown", sets: 3, reps: "12 lần", weightKg: 20 },
    ]
  },
  {
    id: "back-guide",
    title: "Bài tập lưng xô và lưng trên",
    badge: "Chuyên đề Kéo & Tư thế",
    summary: "Các bài tập lưng xô và lưng trên: kéo xà xuống, hít xà, kéo cáp ngồi, kéo tạ đòn gập người. Phân biệt động tác kéo dọc và kéo ngang.",
    highlights: [
      "Kéo dọc (Lat Pulldown, Pull-Up) phát triển bề rộng cơ xô.",
      "Kéo ngang (Seated Cable Row, Barbell Row) tăng độ dày lưng trên và chống vai cuộn.",
      "Khởi phát mọi nhịp kéo bằng cách ghìm và khép bả vai trước khi gập khuỷu tay."
    ],
    sections: [
      {
        heading: "1. Phân biệt kéo dọc và kéo ngang",
        body: "Một buổi tập lưng cân bằng cần có cả chuyển động kéo từ trên xuống (kéo dọc) lẫn chuyển động kéo từ trước ra sau (kéo ngang) để phát triển toàn diện cơ xô, cơ trám và cơ thang giữa."
      },
      {
        heading: "2. Bảo vệ lưng dưới khi kéo tạ nặng",
        body: "Với các bài gập người như Bent-Over Barbell Row hoặc Deadlift, luôn gồng chặt cơ bụng và giữ cột sống trung lập thay vì dùng đà hất tạ."
      }
    ],
    routineA: [
      { exerciseId: "lat-pulldown", sets: 3, reps: "10 lần", weightKg: 45 },
      { exerciseId: "seated-cable-row", sets: 3, reps: "10 lần", weightKg: 45 },
      { exerciseId: "cable-face-pull", sets: 3, reps: "15 lần", weightKg: 15 },
    ],
    routineB: [
      { exerciseId: "bent-over-barbell-row", sets: 3, reps: "8 lần", weightKg: 55 },
      { exerciseId: "chest-supported-tbar-row", sets: 3, reps: "10 lần", weightKg: 35 },
      { exerciseId: "straight-arm-cable-pulldown", sets: 3, reps: "12 lần", weightKg: 20 },
    ]
  }
];

export function getMuscleGroupMeta(id: MuscleGroupId): MuscleGroupMeta {
  return MUSCLE_GROUPS.find((m) => m.id === id) ?? MUSCLE_GROUPS[0];
}

export function getEquipmentMeta(id: EquipmentId): EquipmentMeta {
  return EQUIPMENT_LIST.find((e) => e.id === id) ?? EQUIPMENT_LIST[0];
}

export function countExercisesForMuscle(id: MuscleGroupId): number {
  return ATLAS_EXERCISES.filter((ex) => ex.primaryMuscle === id).length;
}

export function countExercisesForEquipment(id: EquipmentId): number {
  return ATLAS_EXERCISES.filter((ex) => ex.equipment.includes(id)).length;
}
