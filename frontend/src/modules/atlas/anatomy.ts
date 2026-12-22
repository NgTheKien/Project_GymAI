export type MuscleKey =
  | "neck"
  | "trapezius"
  | "front-deltoids"
  | "side-deltoids"
  | "back-deltoids"
  | "chest"
  | "upper-back"
  | "lats"
  | "lower-back"
  | "biceps"
  | "triceps"
  | "forearm"
  | "abs"
  | "obliques"
  | "gluteal"
  | "quadriceps"
  | "hamstring"
  | "adductor"
  | "abductors"
  | "calves";

export interface MuscleEntry {
  key: MuscleKey;
  name: string;
  nameEn: string;
  label: string;
  labelEn: string;
  hint: string;
}

export const MUSCLE_BY_KEY: Record<MuscleKey, MuscleEntry> = {
  neck: {
    key: "neck",
    name: "Cổ",
    nameEn: "Neck",
    label: "Cổ",
    labelEn: "Neck",
    hint: "Giữ cổ trung lập, tránh rướn cằm",
  },
  trapezius: {
    key: "trapezius",
    name: "Cơ thang",
    nameEn: "Traps",
    label: "Cơ thang",
    labelEn: "Traps",
    hint: "Nhún vai, kéo tạ cao, giữ bả vai ổn định",
  },
  "front-deltoids": {
    key: "front-deltoids",
    name: "Vai trước",
    nameEn: "Front Delts",
    label: "Vai trước",
    labelEn: "Front Delts",
    hint: "Đẩy vai qua đầu, nâng tạ phía trước",
  },
  "side-deltoids": {
    key: "side-deltoids",
    name: "Vai giữa",
    nameEn: "Side Delts",
    label: "Vai giữa",
    labelEn: "Side Delts",
    hint: "Dang vai sang ngang, kiểm soát nhịp hạ tạ",
  },
  "back-deltoids": {
    key: "back-deltoids",
    name: "Vai sau",
    nameEn: "Rear Delts",
    label: "Vai sau",
    labelEn: "Rear Delts",
    hint: "Kéo cáp ngang mặt, bay vai sau",
  },
  chest: {
    key: "chest",
    name: "Ngực",
    nameEn: "Chest",
    label: "Ngực",
    labelEn: "Chest",
    hint: "Đẩy ngực, ép ngực, hít đất hết biên độ",
  },
  "upper-back": {
    key: "upper-back",
    name: "Lưng trên",
    nameEn: "Upper Back",
    label: "Lưng trên",
    labelEn: "Upper Back",
    hint: "Khép bả vai khi kéo xô hoặc chèo tạ",
  },
  lats: {
    key: "lats",
    name: "Xô",
    nameEn: "Lats",
    label: "Xô",
    labelEn: "Lats",
    hint: "Kéo khuỷu tay về phía hông, giữ lưng thẳng",
  },
  "lower-back": {
    key: "lower-back",
    name: "Lưng dưới",
    nameEn: "Lower Back",
    label: "Lưng dưới",
    labelEn: "Lower Back",
    hint: "Gồng cơ lõi, giữ cột sống thắt lưng trung lập",
  },
  biceps: {
    key: "biceps",
    name: "Tay trước",
    nameEn: "Biceps",
    label: "Tay trước",
    labelEn: "Biceps",
    hint: "Cố định khuỷu tay bên thân khi cuốn tạ",
  },
  triceps: {
    key: "triceps",
    name: "Tay sau",
    nameEn: "Triceps",
    label: "Tay sau",
    labelEn: "Triceps",
    hint: "Duỗi thẳng khuỷu tay, không lắc vai",
  },
  forearm: {
    key: "forearm",
    name: "Cẳng tay",
    nameEn: "Forearms",
    label: "Cẳng tay",
    labelEn: "Forearms",
    hint: "Giữ cổ tay vững khi cầm nắm và kéo tạ",
  },
  abs: {
    key: "abs",
    name: "Bụng",
    nameEn: "Abs",
    label: "Bụng",
    labelEn: "Abs",
    hint: "Gập thân có kiểm soát, không kéo cổ",
  },
  obliques: {
    key: "obliques",
    name: "Liên sườn",
    nameEn: "Obliques",
    label: "Liên sườn",
    labelEn: "Obliques",
    hint: "Kiểm soát xoay thân và giữ thăng bằng hông",
  },
  gluteal: {
    key: "gluteal",
    name: "Mông",
    nameEn: "Glutes",
    label: "Mông",
    labelEn: "Glutes",
    hint: "Siết mông khi duỗi hông, đạp đều gót chân",
  },
  quadriceps: {
    key: "quadriceps",
    name: "Đùi trước",
    nameEn: "Quads",
    label: "Đùi trước",
    labelEn: "Quads",
    hint: "Gối đi theo hướng mũi chân, không chụm gối",
  },
  hamstring: {
    key: "hamstring",
    name: "Đùi sau",
    nameEn: "Hamstrings",
    label: "Đùi sau",
    labelEn: "Hamstrings",
    hint: "Đẩy hông ra sau có kiểm soát, giữ lưng phẳng",
  },
  adductor: {
    key: "adductor",
    name: "Đùi trong",
    nameEn: "Adductors",
    label: "Đùi trong",
    labelEn: "Adductors",
    hint: "Khép đùi nhẹ nhàng, giữ vững khớp háng",
  },
  abductors: {
    key: "abductors",
    name: "Hông ngoài",
    nameEn: "Abductors",
    label: "Hông ngoài",
    labelEn: "Abductors",
    hint: "Dạng chân ổn định, tránh nghiêng chậu",
  },
  calves: {
    key: "calves",
    name: "Bắp chân",
    nameEn: "Calves",
    label: "Bắp chân",
    labelEn: "Calves",
    hint: "Nhón gót hết biên độ và dừng ngắn ở đỉnh",
  },
};
