export interface SessionSubCategory {
  key: string;
  labelVi: string;
  labelEn: string;
  type: "STRENGTH" | "WARMUP" | "CARDIO";
}

export const SESSION_SUBCATEGORIES: SessionSubCategory[] = [
  { key: "FULL_BODY_WARMUP", labelVi: "Khởi động chung", labelEn: "General Warmup", type: "WARMUP" },
  { key: "SHOULDER_WARMUP", labelVi: "Kích hoạt vai & ngực", labelEn: "Shoulder & Chest Prep", type: "WARMUP" },
  { key: "HIP_WARMUP", labelVi: "Kích hoạt mông & hông", labelEn: "Hip & Glute Prep", type: "WARMUP" },
  { key: "KNEE_WARMUP", labelVi: "Khởi động khớp gối", labelEn: "Knee Mobility", type: "WARMUP" },
  { key: "DYNAMIC_STRETCH", labelVi: "Giãn cơ động", labelEn: "Dynamic Stretch", type: "WARMUP" },
  { key: "RUNNING", labelVi: "Chạy bộ", labelEn: "Running", type: "CARDIO" },
  { key: "WALKING", labelVi: "Đi bộ dốc", labelEn: "Incline Walking", type: "CARDIO" },
  { key: "CYCLING", labelVi: "Đạp xe", labelEn: "Cycling", type: "CARDIO" },
  { key: "JUMP_ROPE", labelVi: "Nhảy dây", labelEn: "Jump Rope", type: "CARDIO" },
  { key: "ROWING", labelVi: "Máy chèo thuyền", labelEn: "Rowing", type: "CARDIO" },
  { key: "HIIT", labelVi: "HIIT", labelEn: "HIIT", type: "CARDIO" },
];

export function filterBeginnerExercises<T extends { level?: string }>(items: T[]): T[] {
  return items.filter((item) => item.level === "BEGINNER");
}

export function filterVideoExercises<T extends { videoUrl?: string | null }>(items: T[]): T[] {
  return items.filter((item) => Boolean(item.videoUrl && item.videoUrl.trim()));
}
