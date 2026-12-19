import { MemberEquipmentGuideCard } from "./MemberEquipmentGuideCard";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AppShell } from "../../shared/components/AppShell";
import { Button } from "../../shared/components/Button";
import { CommandPalette, normalizeViSearch } from "../../shared/components/CommandPalette";
import { LogoWordmark } from "../../shared/components/LogoWordmark";
import { ThemeToggle } from "../../shared/components/ThemeToggle";
import { Toast } from "../../shared/components/Toast";
import { LanguageToggle, useLocale } from "../../shared/i18n/LocaleContext";
import { EmptyState } from "../../shared/ui/GymFlowPrimitives";
import { GlidePillTabs } from "../../shared/ui/MotionPrimitives";
import { useAuth } from "../auth/AuthContext";
import fullCatalogRaw from "./gymflowFullCatalog.json";
import extrasRaw from "./gymflowAtlasExtras.json";
import { ExerciseDetailModal, type AtlasExerciseDetailItem } from "./ExerciseDetailModal";
import importedLibRaw from "./gymflowImportedLibrary.json";
import { GymFlowMuscleMap } from "./GymFlowMuscleMap";
import { ExerciseMotionPlayer } from "./ExerciseMotionPlayer";
import {
  ATLAS_EXERCISES,
  countExercisesForEquipment,
  countExercisesForMuscle,
  EQUIPMENT_LIST,
  getEquipmentMeta,
  getMuscleGroupMeta,
  MUSCLE_GROUPS,
  TRAINING_GUIDES,
  type AtlasExercise,
  type EquipmentId,
  type ExerciseDifficulty,
  type ExerciseMechanic,
  type MuscleGroupId,
  type MuscleRegionCategory,
  type TrainingGuideArticle,
} from "./trainingAtlasData";

type AtlasTab = "HOME" | "EXERCISES" | "MUSCLES" | "EQUIPMENT" | "GUIDES" | "SCHEDULES";

interface ScheduleEntry {
  uid: string;
  exerciseId: string;
  sets: number;
  reps: string;
  weightKg: number;
  completedSets: number;
}

interface BrowserScheduleState {
  A: ScheduleEntry[];
  B: ScheduleEntry[];
}

const SCHEDULE_STORAGE_KEY = "gymai.atlas.schedule.v1";

function loadSchedule(): BrowserScheduleState {
  if (typeof window === "undefined") return { A: [], B: [] };
  try {
    const raw = window.localStorage.getItem(SCHEDULE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BrowserScheduleState;
      if (Array.isArray(parsed.A) && Array.isArray(parsed.B)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  const defaultGuide = TRAINING_GUIDES[0];
  return {
    A: defaultGuide.routineA.map((r, i) => ({
      uid: `init-a-${i}`,
      exerciseId: r.exerciseId,
      sets: r.sets,
      reps: r.reps,
      weightKg: r.weightKg,
      completedSets: 0,
    })),
    B: defaultGuide.routineB.map((r, i) => ({
      uid: `init-b-${i}`,
      exerciseId: r.exerciseId,
      sets: r.sets,
      reps: r.reps,
      weightKg: r.weightKg,
      completedSets: 0,
    })),
  };
}

const REGION_GROUPS: Array<{ id: MuscleRegionCategory; title: string }> = [
  { id: "UPPER", title: "Thân trên" },
  { id: "CORE", title: "Cơ lõi" },
  { id: "LOWER", title: "Thân dưới" },
  { id: "MOBILITY", title: "Linh hoạt & phục hồi" },
];

export function TrainingAtlasPage() {
  const { t } = useLocale();
  const [detailExercise, setDetailExercise] = useState<AtlasExerciseDetailItem | null>(null);
  const [selectedDayPattern, setSelectedDayPattern] = useState<"T2-T4-T6" | "T3-T5-T7" | "ALL">("T2-T4-T6");
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState<AtlasTab>("HOME");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [muscleFilter, setMuscleFilter] = useState<"ALL" | MuscleGroupId>("ALL");
  const [equipmentFilter, setEquipmentFilter] = useState<"ALL" | EquipmentId>("ALL");
  const [difficultyFilter, setDifficultyFilter] = useState<"ALL" | ExerciseDifficulty>("ALL");
  const [mechanicFilter, setMechanicFilter] = useState<"ALL" | ExerciseMechanic>("ALL");
  const [sortBy, setSortBy] = useState<"AZ" | "ZA" | "DIFFICULTY">("AZ");

  const [selectedExercise, setSelectedExercise] = useState<AtlasExercise | null>(null);
  const [selectedArticle, setSelectedArticle] = useState<TrainingGuideArticle>(TRAINING_GUIDES[0]);
  const [schedule, setSchedule] = useState<BrowserScheduleState>(loadSchedule);
  const [activeDay, setActiveDay] = useState<"A" | "B">("A");
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [cmdkOpen, setCmdkOpen] = useState<boolean>(false);

  useEffect(() => {
    const tabParam = searchParams.get("tab") as AtlasTab | null;
    const eqParam = searchParams.get("equipment") as EquipmentId | null;
    const muscleParam = searchParams.get("muscle") as MuscleGroupId | null;
    if (tabParam && ["HOME", "EXERCISES", "MUSCLES", "EQUIPMENT", "GUIDES", "SCHEDULES"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
    if (eqParam && EQUIPMENT_LIST.some((e) => e.id === eqParam)) {
      setEquipmentFilter(eqParam);
      setActiveTab("EXERCISES");
    }
    if (muscleParam && MUSCLE_GROUPS.some((m) => m.id === muscleParam)) {
      setMuscleFilter(muscleParam);
      setActiveTab("EXERCISES");
    }
  }, [searchParams]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(schedule));
    } catch {
      // ignore
    }
  }, [schedule]);

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = ATLAS_EXERCISES.filter((ex) => {
      if (muscleFilter !== "ALL" && ex.primaryMuscle !== muscleFilter && !ex.secondaryMuscles.includes(muscleFilter)) {
        return false;
      }
      if (equipmentFilter !== "ALL" && !ex.equipment.includes(equipmentFilter)) {
        return false;
      }
      if (difficultyFilter !== "ALL" && ex.difficulty !== difficultyFilter) {
        return false;
      }
      if (mechanicFilter !== "ALL" && ex.mechanic !== mechanicFilter) {
        return false;
      }
      if (q) {
        const nq = normalizeViSearch(q);
        const mName = normalizeViSearch(getMuscleGroupMeta(ex.primaryMuscle).name);
        const eqNames = normalizeViSearch(ex.equipment.map((id) => getEquipmentMeta(id).name).join(" "));
        return (
          normalizeViSearch(ex.name).includes(nq) ||
          normalizeViSearch(ex.englishName).includes(nq) ||
          mName.includes(nq) ||
          eqNames.includes(nq)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "ZA") return b.name.localeCompare(a.name, "vi");
      if (sortBy === "DIFFICULTY") return a.difficulty.localeCompare(b.difficulty, "vi");
      return a.name.localeCompare(b.name, "vi");
    });
  }, [searchQuery, muscleFilter, equipmentFilter, difficultyFilter, mechanicFilter, sortBy]);

  const resetFilters = () => {
    setSearchQuery("");
    setMuscleFilter("ALL");
    setEquipmentFilter("ALL");
    setDifficultyFilter("ALL");
    setMechanicFilter("ALL");
    setSearchParams({}, { replace: true });
  };

  const addExerciseToSchedule = (ex: AtlasExercise, day: "A" | "B") => {
    setSchedule((prev) => ({
      ...prev,
      [day]: [
        ...prev[day],
        {
          uid: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          exerciseId: ex.id,
          sets: ex.defaultSets,
          reps: `${ex.defaultReps} lần`,
          weightKg: ex.defaultWeightKg,
          completedSets: 0,
        },
      ],
    }));
    setToastMsg(`Đã thêm "${ex.name}" vào Lịch tập Buổi ${day}.`);
  };

  const applyArticleToSchedule = (article: TrainingGuideArticle) => {
    setSchedule({
      A: article.routineA.map((r, i) => ({
        uid: `art-a-${Date.now()}-${i}`,
        exerciseId: r.exerciseId,
        sets: r.sets,
        reps: r.reps,
        weightKg: r.weightKg,
        completedSets: 0,
      })),
      B: article.routineB.map((r, i) => ({
        uid: `art-b-${Date.now()}-${i}`,
        exerciseId: r.exerciseId,
        sets: r.sets,
        reps: r.reps,
        weightKg: r.weightKg,
        completedSets: 0,
      })),
    });
    setActiveTab("SCHEDULES");
    setToastMsg(`Đã lưu giáo án "${article.title}" vào Lịch tập A/B trên trình duyệt.`);
  };

  const syncDayToWorkoutLogs = (day: "A" | "B") => {
    const entries = schedule[day];
    const presetSets: Array<{
      exercise: "SQUAT" | "BENCH_PRESS" | "DEADLIFT";
      weightKg: number;
      reps: number;
      rpe: number;
    }> = [];

    for (const entry of entries) {
      const ex = ATLAS_EXERCISES.find((item) => item.id === entry.exerciseId);
      if (ex?.coreAiExercise) {
        const numericReps = parseInt(entry.reps, 10) || ex.defaultReps;
        presetSets.push({
          exercise: ex.coreAiExercise,
          weightKg: entry.weightKg > 0 ? entry.weightKg : ex.defaultWeightKg,
          reps: numericReps,
          rpe: 7,
        });
      }
    }

    if (presetSets.length === 0) {
      setToastMsg("Buổi tập này chưa có bài Big-3 (Squat/Bench/Deadlift) để đồng bộ sang nhật ký tạ.");
      return;
    }

    if (user?.role === "MEMBER") {
      navigate(
        `/app/logs?templateTitle=${encodeURIComponent(`Lịch tập Buổi ${day}`)}&preset=${encodeURIComponent(
          JSON.stringify(presetSets)
        )}`
      );
    } else {
      navigate("/register");
    }
  };

  const renderExerciseCard = (ex: AtlasExercise) => {
    const primaryMeta = getMuscleGroupMeta(ex.primaryMuscle);
    return (
      <article
        key={ex.id}
        className="gymai-atlas-card"
        style={{ cursor: "pointer" }}
        onClick={() => setSelectedExercise(ex)}
      >
        <div>
          <ExerciseMotionPlayer exercise={ex} compact />
          <div className="gymai-atlas-card__top" style={{ marginBottom: 8 }}>
            <span className="gymai-atlas-card__tag">Cơ chính: {primaryMeta.name}</span>
            <span className="gymai-atlas-card__badge">
              {ex.difficulty} · {ex.mechanic}
            </span>
          </div>
          <h3 className="gymai-atlas-card__title" style={{ marginBottom: 2 }}>
            {ex.name}
          </h3>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>
            {ex.englishName}
          </div>
          <p className="gymai-atlas-card__desc line-clamp-2">{ex.summary}</p>
        </div>

        <div
          className="gymai-atlas-card__rule"
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}
        >
          <span>{ex.equipment.map((id) => getEquipmentMeta(id).name).join(", ")}</span>
          <span style={{ color: "var(--brand-pine)", fontWeight: 600, whiteSpace: "nowrap" }}>
            {t("Chi tiết →", "Details →")}
          </span>
        </div>
      </article>
    );
  };

  const mainContent = (
    <>
      {toastMsg && (
        <div style={{ marginBottom: 18 }}>
          <Toast variant="success" message={toastMsg} onClose={() => setToastMsg(null)} />
        </div>
      )}

      {/* Sub-navigation bar matching Carbon & Volt Lab GlidePillTabs */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          marginBottom: 22,
        }}
      >
        <GlidePillTabs
          ariaLabel={t("Chuyên mục GymATLAS", "GymATLAS sections")}
          active={activeTab}
          onChange={setActiveTab}
          darkSurface={false}
          options={[
            { id: "HOME", label: t("Tổng quan", "Overview") },
            { id: "EXERCISES", label: t(`Thư viện (${ATLAS_EXERCISES.length})`, `Exercises (${ATLAS_EXERCISES.length})`) },
            { id: "MUSCLES", label: t(`Nhóm cơ (${MUSCLE_GROUPS.length})`, `Muscles (${MUSCLE_GROUPS.length})`) },
            { id: "EQUIPMENT", label: t(`Dụng cụ (${EQUIPMENT_LIST.length})`, `Equipment (${EQUIPMENT_LIST.length})`) },
            { id: "GUIDES", label: t(`Hướng dẫn (${TRAINING_GUIDES.length})`, `Guides (${TRAINING_GUIDES.length})`) },
            { id: "SCHEDULES", label: t(`Lịch tập (${schedule.A.length + schedule.B.length})`, `Schedules (${schedule.A.length + schedule.B.length})`) },
          ]}
        />
      </div>

      {/* ====================================================================
          TAB 1: TỔNG QUAN (GYMATLAS HOME PARITY)
         ==================================================================== */}
      {activeTab === "HOME" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
          <section className="gymai-card">
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--brand-pine)",
                marginBottom: 8,
              }}
            >
              57 bài tập · 22 nhóm cơ · 13 loại dụng cụ · Hướng dẫn tiếng Việt
            </div>
            <h2 style={{ margin: "0 0 8px", fontSize: "clamp(24px, 3vw, 34px)", fontWeight: 600 }}>
              Khám phá bài tập Gym. Tập luyện đúng cách.
            </h2>
            <p style={{ margin: "0 0 18px", fontSize: 15, color: "var(--text-secondary)", maxWidth: 680 }}>
              Thư viện bài tập Gym giúp bạn hiểu rõ từng nhóm cơ, tra cứu kỹ thuật từng bước, lựa
              chọn dụng cụ phù hợp và lưu lịch tập A/B ngay trên trình duyệt.
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <input
                type="search"
                className="gymai-input"
                style={{ maxWidth: 360 }}
                placeholder="Tìm nhanh bài tập, nhóm cơ hoặc dụng cụ..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setActiveTab("EXERCISES");
                }}
              />
              <Button variant="primary" size="md" onClick={() => setActiveTab("EXERCISES")}>
                Mở thư viện 57 bài tập →
              </Button>
              <Button variant="secondary" size="md" onClick={() => setActiveTab("MUSCLES")}>
                Bản đồ 22 nhóm cơ
              </Button>
            </div>
          </section>

          {/* Khám phá theo nhóm cơ (Top 8) */}
          <section>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>Khám phá theo nhóm cơ</h3>
              <button
                type="button"
                className="gymai-btn gymai-btn--ghost gymai-btn--sm"
                onClick={() => setActiveTab("MUSCLES")}
              >
                Xem tất cả 22 nhóm cơ →
              </button>
            </div>
            <div className="gymai-atlas-grid">
              {MUSCLE_GROUPS.slice(0, 8).map((mg) => (
                <button
                  key={mg.id}
                  type="button"
                  className="gymai-atlas-card"
                  style={{ textAlign: "left", cursor: "pointer" }}
                  onClick={() => {
                    setMuscleFilter(mg.id);
                    setActiveTab("EXERCISES");
                  }}
                >
                  <div className="gymai-atlas-card__top">
                    <span className="gymai-atlas-card__tag">{mg.categoryLabel}</span>
                    <span className="gymai-atlas-card__badge tabular-nums">
                      {countExercisesForMuscle(mg.id)} bài tập
                    </span>
                  </div>
                  <div className="gymai-atlas-card__title">{mg.name}</div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{mg.englishName}</div>
                </button>
              ))}
            </div>
          </section>

          {/* Bài tập phổ biến (Đa khớp) */}
          <section>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>Bài tập phổ biến (Đa khớp)</h3>
              <button
                type="button"
                className="gymai-btn gymai-btn--ghost gymai-btn--sm"
                onClick={() => {
                  setMechanicFilter("Đa khớp");
                  setActiveTab("EXERCISES");
                }}
              >
                Xem toàn bộ bài tập →
              </button>
            </div>
            <div className="gymai-atlas-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
              {ATLAS_EXERCISES.filter((e) => e.popular).slice(0, 6).map(renderExerciseCard)}
            </div>
          </section>

          {/* Khám phá theo dụng cụ (Top 6 + nút xem 13 dụng cụ) */}
          <section>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0, fontSize: 19, fontWeight: 600 }}>Khám phá theo dụng cụ</h3>
              <button
                type="button"
                className="gymai-btn gymai-btn--ghost gymai-btn--sm"
                onClick={() => setActiveTab("EQUIPMENT")}
              >
                Xem tất cả 13 dụng cụ tập →
              </button>
            </div>
            <div className="gymai-atlas-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
              {EQUIPMENT_LIST.slice(0, 6).map((eq) => (
                <button
                  key={eq.id}
                  type="button"
                  className="gymai-atlas-card"
                  style={{ textAlign: "left", cursor: "pointer" }}
                  onClick={() => {
                    setEquipmentFilter(eq.id);
                    setActiveTab("EXERCISES");
                  }}
                >
                  <div className="gymai-atlas-card__top">
                    <span className="gymai-atlas-card__tag">Dụng cụ</span>
                    <span className="gymai-atlas-card__badge tabular-nums">
                      {countExercisesForEquipment(eq.id)} bài tập
                    </span>
                  </div>
                  <div className="gymai-atlas-card__title">{eq.name}</div>
                  <p className="gymai-atlas-card__desc">{eq.description}</p>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ====================================================================
          TAB 2: THƯ VIỆN 57 BÀI TẬP + BỘ LỌC ĐẦY ĐỦ
         ==================================================================== */}
      {activeTab === "EXERCISES" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div className="gymai-card" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                gap: 10,
              }}
            >
              <input
                type="search"
                aria-label="Tìm tên bài tập"
                className="gymai-input"
                placeholder="Tìm tên bài tập (VN / EN)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />

              <select
                aria-label="Lọc theo nhóm cơ"
                className="gymai-select"
                value={muscleFilter}
                onChange={(e) => setMuscleFilter(e.target.value as "ALL" | MuscleGroupId)}
              >
                <option value="ALL">Tất cả 22 nhóm cơ</option>
                {MUSCLE_GROUPS.map((mg) => (
                  <option key={mg.id} value={mg.id}>
                    {mg.name} ({countExercisesForMuscle(mg.id)})
                  </option>
                ))}
              </select>

              <select
                aria-label="Lọc theo dụng cụ"
                className="gymai-select"
                value={equipmentFilter}
                onChange={(e) => setEquipmentFilter(e.target.value as "ALL" | EquipmentId)}
              >
                <option value="ALL">Tất cả 13 dụng cụ</option>
                {EQUIPMENT_LIST.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.name} ({countExercisesForEquipment(eq.id)})
                  </option>
                ))}
              </select>

              <select
                aria-label="Lọc theo độ khó"
                className="gymai-select"
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value as "ALL" | ExerciseDifficulty)}
              >
                <option value="ALL">Mọi độ khó</option>
                <option value="Người mới">Người mới</option>
                <option value="Trung bình">Trung bình</option>
              </select>

              <select
                aria-label="Lọc theo loại chuyển động"
                className="gymai-select"
                value={mechanicFilter}
                onChange={(e) => setMechanicFilter(e.target.value as "ALL" | ExerciseMechanic)}
              >
                <option value="ALL">Mọi loại bài tập</option>
                <option value="Đa khớp">Đa khớp</option>
                <option value="Đơn khớp">Đơn khớp</option>
                <option value="Linh hoạt">Linh hoạt</option>
                <option value="Phục hồi">Phục hồi</option>
              </select>

              <select
                aria-label="Sắp xếp"
                className="gymai-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "AZ" | "ZA" | "DIFFICULTY")}
              >
                <option value="AZ">Tên A–Z</option>
                <option value="ZA">Tên Z–A</option>
                <option value="DIFFICULTY">Độ khó</option>
              </select>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <span className="tabular-nums" style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                Hiển thị <strong>{filteredExercises.length}</strong> / {ATLAS_EXERCISES.length} bài tập
              </span>
              {(searchQuery || muscleFilter !== "ALL" || equipmentFilter !== "ALL" || difficultyFilter !== "ALL" || mechanicFilter !== "ALL") && (
                <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                  Xóa bộ lọc
                </Button>
              )}
            </div>
          </div>

          {filteredExercises.length === 0 ? (
            <EmptyState
              title={t("Không tìm thấy bài tập phù hợp", "No matching exercises found")}
              description={t(
                "Thử đổi từ khóa tiếng Việt không dấu, tên tiếng Anh hoặc xóa bộ lọc hiện tại.",
                "Try another Vietnamese/English keyword or reset active filters."
              )}
              actionLabel={t("Xóa bộ lọc", "Reset filters")}
              onAction={resetFilters}
            />
          ) : (
            <div className="gymai-atlas-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))" }}>
              {filteredExercises.map(renderExerciseCard)}
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          TAB 3: BẢN ĐỒ GIẢI PHẪU 22 NHÓM CƠ
         ==================================================================== */}
      {activeTab === "MUSCLES" && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0, 0.85fr) minmax(0, 1.15fr)",
            gap: 22,
            alignItems: "start",
          }}
        >
          <GymFlowMuscleMap
            selectedMuscle={muscleFilter === "ALL" ? null : muscleFilter}
            onSelectMuscle={(id: MuscleGroupId) => {
              setMuscleFilter(id);
              setActiveTab("EXERCISES");
            }}
          />

          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {REGION_GROUPS.map((region) => {
              const items = MUSCLE_GROUPS.filter((m) => m.category === region.id);
              return (
                <section key={region.id} className="gymai-card" style={{ padding: 20 }}>
                  <h3 style={{ margin: "0 0 12px", fontSize: 17, fontWeight: 600 }}>
                    {region.title} ({items.length} nhóm cơ)
                  </h3>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))",
                      gap: 10,
                    }}
                  >
                    {items.map((mg) => (
                      <button
                        key={mg.id}
                        type="button"
                        onClick={() => {
                          setMuscleFilter(mg.id);
                          setActiveTab("EXERCISES");
                        }}
                        style={{
                          padding: "11px 13px",
                          borderRadius: 10,
                          border: "1px solid var(--border-subtle)",
                          background: "var(--bg-surface)",
                          color: "var(--text-primary)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 8,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        <span style={{ fontWeight: 600, fontSize: 13 }}>{mg.name}</span>
                        <span className="gymai-chip gymai-chip--info tabular-nums">
                          {countExercisesForMuscle(mg.id)}
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 4: ĐỦ 13 LOẠI DỤNG CỤ TẬP GYM
         ==================================================================== */}
      {activeTab === "EQUIPMENT" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
            <strong>13 loại dụng cụ</strong> trong thư viện — nhấn vào từng dụng cụ để lọc danh sách bài tập tương ứng.
          </div>
          <div className="gymai-atlas-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
            {EQUIPMENT_LIST.map((eq) => (
              <button
                key={eq.id}
                type="button"
                className="gymai-atlas-card"
                style={{ textAlign: "left", cursor: "pointer" }}
                onClick={() => {
                  setEquipmentFilter(eq.id);
                  setActiveTab("EXERCISES");
                }}
              >
                <div className="gymai-atlas-card__top">
                  <span className="gymai-atlas-card__tag">{eq.name}</span>
                  <span className="gymai-atlas-card__badge tabular-nums">
                    {countExercisesForEquipment(eq.id)} bài tập
                  </span>
                </div>
                <p className="gymai-atlas-card__desc">{eq.description}</p>
                <div className="gymai-atlas-card__rule">An toàn: {eq.safetyNote}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 5: CHUYÊN ĐỀ HƯỚNG DẪN & LỊCH TẬP MẪU
         ==================================================================== */}
      {activeTab === "GUIDES" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div className="gymai-atlas-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
            {TRAINING_GUIDES.map((art) => {
              const isSelected = selectedArticle.id === art.id;
              return (
                <button
                  key={art.id}
                  type="button"
                  className="gymai-atlas-card"
                  style={{
                    textAlign: "left",
                    cursor: "pointer",
                    borderColor: isSelected ? "var(--brand-orange)" : undefined,
                  }}
                  onClick={() => setSelectedArticle(art)}
                >
                  <div className="gymai-atlas-card__top">
                    <span className="gymai-atlas-card__tag">{art.badge}</span>
                  </div>
                  <h3 className="gymai-atlas-card__title">{art.title}</h3>
                  <p className="gymai-atlas-card__desc">{art.summary}</p>
                </button>
              );
            })}
          </div>

          <article className="gymai-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap", marginBottom: 16 }}>
              <div>
                <span className="gymai-chip gymai-chip--warning">{selectedArticle.badge}</span>
                <h2 style={{ margin: "10px 0 6px", fontSize: 22, fontWeight: 600 }}>
                  {selectedArticle.title}
                </h2>
                <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
                  {selectedArticle.summary}
                </p>
              </div>
              <Button variant="primary" size="md" onClick={() => applyArticleToSchedule(selectedArticle)}>
                Lưu giáo án vào Lịch tập A/B →
              </Button>
            </div>

            <div className="gymai-auth-notice" style={{ marginBottom: 18 }}>
              <strong>Điểm cốt lõi cần nhớ:</strong>
              <ul style={{ margin: "8px 0 0", paddingLeft: 20 }}>
                {selectedArticle.highlights.map((h, i) => (
                  <li key={i} style={{ marginBottom: 4 }}>{h}</li>
                ))}
              </ul>
            </div>

            <div style={{ display: "grid", gap: 14, marginBottom: 20 }}>
              {selectedArticle.sections.map((sec, i) => (
                <div key={i}>
                  <h4 style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 600 }}>{sec.heading}</h4>
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.65, color: "var(--text-secondary)" }}>
                    {sec.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="gymai-why-grid">
              {(["A", "B"] as const).map((day) => {
                const list = day === "A" ? selectedArticle.routineA : selectedArticle.routineB;
                return (
                  <div
                    key={day}
                    style={{
                      padding: 16,
                      borderRadius: 12,
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <strong style={{ display: "block", marginBottom: 10, color: "var(--brand-orange-light)" }}>
                      Buổi {day}
                    </strong>
                    {list.map((item, i) => {
                      const ex = ATLAS_EXERCISES.find((e) => e.id === item.exerciseId);
                      return (
                        <div
                          key={i}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            padding: "6px 0",
                            borderBottom: "1px solid var(--border-row)",
                            fontSize: 13,
                          }}
                        >
                          <span>{ex?.name ?? item.exerciseId}</span>
                          <strong className="tabular-nums">
                            {item.sets} hiệp × {item.reps}
                          </strong>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </article>
        </div>
      )}

      {/* ====================================================================
          TAB 6: LỊCH TẬP CÁ NHÂN LƯU TRÊN TRÌNH DUYỆT (LOCALSTORAGE A/B)
         ==================================================================== */}
      {activeTab === "SCHEDULES" && (
        <section className="gymai-card">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 18,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "var(--brand-orange)",
                  marginBottom: 4,
                }}
              >
                Lịch tập lưu trực tiếp trên trình duyệt (không mất khi tải lại trang)
              </div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
                Lịch tập xen kẽ Buổi {activeDay}
              </h2>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <div className="gymai-segmented" role="tablist">
                {(["A", "B"] as const).map((day) => (
                  <button
                    key={day}
                    type="button"
                    role="tab"
                    aria-selected={activeDay === day}
                    className={`gymai-segmented__btn ${
                      activeDay === day ? "gymai-segmented__btn--active" : ""
                    }`}
                    onClick={() => setActiveDay(day)}
                  >
                    Buổi {day} ({schedule[day].length})
                  </button>
                ))}
              </div>
              <Button variant="secondary" size="sm" onClick={() => setActiveTab("EXERCISES")}>
                + Thêm bài từ thư viện
              </Button>
              <Button variant="primary" size="sm" onClick={() => syncDayToWorkoutLogs(activeDay)}>
                Nạp Big-3 vào Nhật ký tạ →
              </Button>
            </div>
          </div>

          {schedule[activeDay].length === 0 ? (
            <div className="gymai-auth-notice" style={{ textAlign: "center", padding: 28 }}>
              Buổi {activeDay} chưa có bài tập nào. Hãy mở <strong>Thư viện bài tập</strong> và bấm
              “Thêm vào lịch tập”.
            </div>
          ) : (
            <div className="gymai-table-wrap">
              <table className="gymai-table">
                <thead>
                  <tr>
                    <th>Bài tập</th>
                    <th>Nhóm cơ chính</th>
                    <th>Số hiệp</th>
                    <th>Số lần / Thời gian</th>
                    <th>Mức tạ (kg)</th>
                    <th>Tiến độ buổi tập</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {schedule[activeDay].map((entry) => {
                    const ex = ATLAS_EXERCISES.find((e) => e.id === entry.exerciseId);
                    const primary = ex ? getMuscleGroupMeta(ex.primaryMuscle).name : "—";
                    const done = entry.completedSets >= entry.sets;
                    return (
                      <tr key={entry.uid}>
                        <td>
                          <button
                            type="button"
                            onClick={() => ex && setSelectedExercise(ex)}
                            style={{
                              background: "transparent",
                              border: "none",
                              padding: 0,
                              color: "var(--text-primary)",
                              fontWeight: 600,
                              cursor: "pointer",
                              textAlign: "left",
                            }}
                          >
                            {ex?.name ?? entry.exerciseId}
                          </button>
                        </td>
                        <td>{primary}</td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            max={10}
                            className="gymai-input"
                            style={{ width: 68 }}
                            value={entry.sets}
                            onChange={(e) => {
                              const val = Math.max(1, Number(e.target.value) || 1);
                              setSchedule((prev) => ({
                                ...prev,
                                [activeDay]: prev[activeDay].map((it) =>
                                  it.uid === entry.uid ? { ...it, sets: val } : it
                                ),
                              }));
                            }}
                          />
                        </td>
                        <td>
                          <input
                            type="text"
                            className="gymai-input"
                            style={{ width: 96 }}
                            value={entry.reps}
                            onChange={(e) => {
                              const val = e.target.value;
                              setSchedule((prev) => ({
                                ...prev,
                                [activeDay]: prev[activeDay].map((it) =>
                                  it.uid === entry.uid ? { ...it, reps: val } : it
                                ),
                              }));
                            }}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="2.5"
                            min={0}
                            className="gymai-input"
                            style={{ width: 82 }}
                            value={entry.weightKg}
                            onChange={(e) => {
                              const val = Math.max(0, Number(e.target.value) || 0);
                              setSchedule((prev) => ({
                                ...prev,
                                [activeDay]: prev[activeDay].map((it) =>
                                  it.uid === entry.uid ? { ...it, weightKg: val } : it
                                ),
                              }));
                            }}
                          />
                        </td>
                        <td>
                          <Button
                            type="button"
                            variant={done ? "primary" : "secondary"}
                            size="sm"
                            onClick={() => {
                              setSchedule((prev) => ({
                                ...prev,
                                [activeDay]: prev[activeDay].map((it) =>
                                  it.uid === entry.uid
                                    ? {
                                        ...it,
                                        completedSets:
                                          it.completedSets >= it.sets ? 0 : it.completedSets + 1,
                                      }
                                    : it
                                ),
                              }));
                            }}
                          >
                            {done
                              ? `✓ Xong ${entry.sets}/${entry.sets}`
                              : `Hiệp ${entry.completedSets}/${entry.sets}`}
                          </Button>
                        </td>
                        <td>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setSchedule((prev) => ({
                                ...prev,
                                [activeDay]: prev[activeDay].filter((it) => it.uid !== entry.uid),
                              }))
                            }
                          >
                            Xóa
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* ====================================================================
          EXERCISE DETAIL MODAL (HƯỚNG DẪN TỪNG BƯỚC + THÊM VÀO LỊCH TẬP)
         ==================================================================== */}
      {selectedExercise && (
        <div
          className="gymai-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedExercise(null)}
        >
          <div
            className="gymai-modal"
            style={{ maxWidth: 640, maxHeight: "90vh", overflowY: "auto" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 10 }}>
              <div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 6 }}>
                  <span className="gymai-chip gymai-chip--info">
                    Cơ chính: {getMuscleGroupMeta(selectedExercise.primaryMuscle).name}
                  </span>
                  <span className="gymai-chip gymai-chip--warning">
                    {selectedExercise.difficulty} · {selectedExercise.mechanic}
                  </span>
                  {selectedExercise.coreAiExercise && (
                    <span className="gymai-chip gymai-chip--success">
                      Hỗ trợ AI Video ({selectedExercise.coreAiExercise})
                    </span>
                  )}
                </div>
                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
                  {selectedExercise.name}
                </h3>
                <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
                  {selectedExercise.englishName} · Dụng cụ:{" "}
                  {selectedExercise.equipment.map((id) => getEquipmentMeta(id).name).join(", ")}
                </div>
              </div>
              <button
                type="button"
                className="gymai-share-modal__close"
                aria-label="Đóng"
                onClick={() => setSelectedExercise(null)}
              >
                ✕
              </button>
            </div>

            <ExerciseMotionPlayer exercise={selectedExercise} />

            <p style={{ margin: "0 0 14px", fontSize: 14, lineHeight: 1.6, color: "var(--text-secondary)" }}>
              {selectedExercise.summary}
            </p>

            {selectedExercise.secondaryMuscles.length > 0 && (
              <div style={{ marginBottom: 14, fontSize: 13 }}>
                <span style={{ color: "var(--text-muted)" }}>Nhóm cơ phụ: </span>
                <strong>
                  {selectedExercise.secondaryMuscles
                    .map((m) => getMuscleGroupMeta(m).name)
                    .join(", ")}
                </strong>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
              <div
                className="rounded-xl border p-4"
                style={{
                  background: "var(--bg-canvas)",
                  borderColor: "var(--border-hairline)",
                }}
              >
                <strong style={{ display: "block", fontSize: 13, color: "var(--brand-pine)", marginBottom: 8 }}>
                  {t("1. Hướng dẫn kỹ thuật & góc đặt máy chuẩn", "1. Technique steps & camera setup")}
                </strong>
                {selectedExercise.coreAiExercise && (
                  <p style={{ margin: "0 0 8px", fontSize: 12, color: "var(--ink-secondary)" }}>
                    {t("Góc quay khuyên dùng:", "Recommended angle:")}{" "}
                    <strong>
                      {selectedExercise.coreAiExercise === "SQUAT"
                        ? "FRONT / SIDE 90°"
                        : "SIDE 90°"}
                    </strong>
                  </p>
                )}
                <ol style={{ margin: 0, paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6 }}>
                  {selectedExercise.steps.map((s, i) => (
                    <li key={i} style={{ fontSize: 13.5, lineHeight: 1.55 }}>{s}</li>
                  ))}
                </ol>
              </div>

              <div
                className="rounded-xl border p-4"
                style={{
                  background: "var(--bg-canvas)",
                  borderColor: "var(--border-hairline)",
                }}
              >
                <strong style={{ display: "block", fontSize: 13, color: "var(--status-err)", marginBottom: 8 }}>
                  {t("2. Điểm lỗi hay gặp cần tránh", "2. Common technique faults")}
                </strong>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {selectedExercise.mistakes.map((m, i) => (
                    <li key={i} style={{ fontSize: 13.5, lineHeight: 1.55, marginBottom: 6 }}>{m}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 10 }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    addExerciseToSchedule(selectedExercise, "A");
                    setSelectedExercise(null);
                  }}
                >
                  + Thêm vào Buổi A
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    addExerciseToSchedule(selectedExercise, "B");
                    setSelectedExercise(null);
                  }}
                >
                  + Thêm vào Buổi B
                </Button>
              </div>

              <Link
                to={
                  user?.role === "MEMBER"
                    ? `/member/video?exerciseCode=${encodeURIComponent(
                        selectedExercise.englishName
                          .toUpperCase()
                          .replace(/[^A-Z0-9]+/g, "_")
                          .replace(/^_+|_+$/g, "")
                      )}`
                    : "/register"
                }
              >
                <Button variant="primary" size="sm">
                  Phân tích lỗi video bài này với AI →
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}

      {Array.isArray((fullCatalogRaw as { articles?: Array<{ id: string; title: string; badge: string; summary: string }> }).articles) &&
        (fullCatalogRaw as { articles: Array<{ id: string; title: string; badge: string; summary: string }> }).articles.length > 0 && (
          <section className="gymai-card" style={{ marginTop: 24 }}>
            <div style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--brand-orange)", marginBottom: 6 }}>
              Kho bài viết chuyên sâu từ GymFlow ({(fullCatalogRaw as { articles: unknown[] }).articles.length} chuyên đề)
            </div>
            <h3 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 600 }}>
              Kiến thức tập luyện, dinh dưỡng &amp; phục hồi
            </h3>
            <div className="gymai-atlas-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
              {(fullCatalogRaw as { articles: Array<{ id: string; title: string; badge: string; summary: string }> }).articles
                .slice(0, 9)
                .map((art) => (
                  <article key={art.id} className="gymai-atlas-card">
                    <div className="gymai-atlas-card__top">
                      <span className="gymai-atlas-card__tag">{art.badge}</span>
                    </div>
                    <h4 className="gymai-atlas-card__title" style={{ fontSize: 15 }}>{art.title}</h4>
                    <p className="gymai-atlas-card__desc">{art.summary}</p>
                  </article>
                ))}
            </div>
          </section>
        )}

      <section className="gymai-card" style={{ marginTop: 24, display: "flex", flexDirection: "column", gap: 16 }}>
        <div>
          <h3 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 600 }}>Dụng cụ &amp; an toàn thiết bị</h3>
          <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
            Hướng dẫn sử dụng và lưu ý an toàn trích xuất từ kho thiết bị GymFlow.
          </p>
        </div>

        <div className="gymai-table-wrap">
          <table className="gymai-table">
            <thead>
              <tr>
                <th>Dụng cụ / Thiết bị</th>
                <th>Cách sử dụng</th>
                <th>Lưu ý an toàn</th>
              </tr>
            </thead>
            <tbody>
              {(extrasRaw as { equipmentGuides: Array<{ id: string; nameVi: string; usageVi: string; safetyVi: string }> }).equipmentGuides.map((eq) => (
                <tr key={eq.id}>
                  <td style={{ fontWeight: 500 }}>{eq.nameVi}</td>
                  <td>{eq.usageVi}</td>
                  <td>{eq.safetyVi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="gymai-card" style={{ marginTop: 24, display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h3 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 600 }}>Giáo án mẫu &amp; Lịch tập theo tuần</h3>
            <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
              Các khung giáo án tham khảo từ GymFlow, có thể chuyển thẳng sang Nhật ký tập luyện để ghi nhận hiệp và mức tạ.
            </p>
          </div>
          <Link to="/app/logs">
            <Button variant="primary" size="sm">Mở Nhật ký tập luyện</Button>
          </Link>
        </div>

        <div className="gymai-card-grid-uniform">
          {(extrasRaw as { samplePlans: Array<{ id: string; name: string; goal: string; scheduleDays: Array<{ day: string; items: string[] }> }> }).samplePlans.map((plan) => (
            <article key={plan.id} className="gymai-exercise-tile">
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <h4 className="gymai-exercise-tile__title">{plan.name}</h4>
                <p style={{ margin: 0, fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>{plan.goal}</p>
                <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }}>
                  {plan.scheduleDays.map((sd) => (
                    <div key={sd.day} style={{ padding: 10, borderRadius: 8, background: "var(--bg-surface)", border: "1px solid var(--border-subtle)" }}>
                      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{sd.day}</div>
                      <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.45 }}>
                        {sd.items.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

<div className="gymai-card" style={{ padding: 20, marginTop: 24, display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <h3 style={{ margin: "0 0 4px", fontSize: 18, fontWeight: 600 }}>Phân bổ buổi tập theo thứ trong tuần</h3>
            <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
              Chọn nhanh mẫu lịch tập để đối chiếu các ngày tập và ngày nghỉ phục hồi.
            </p>
          </div>
          <div className="gymai-segmented" role="group" aria-label="Mẫu lịch theo thứ">
            {(["T2-T4-T6", "T3-T5-T7", "ALL"] as const).map((pat) => (
              <button
                key={pat}
                type="button"
                className={`gymai-segmented__btn ${selectedDayPattern === pat ? "gymai-segmented__btn--active" : ""}`}
                onClick={() => setSelectedDayPattern(pat)}
              >
                {pat === "ALL" ? "Cả tuần" : pat}
              </button>
            ))}
          </div>
        </div>

        <div className="gymai-table-wrap">
          <table className="gymai-table">
            <thead>
              <tr>
                <th>Thứ</th>
                <th>Trạng thái</th>
                <th>Nhóm cơ trọng tâm</th>
              </tr>
            </thead>
            <tbody>
              {[
                { day: "Thứ 2", active: selectedDayPattern !== "T3-T5-T7", focus: "Ngực, Vai trước, Tay sau" },
                { day: "Thứ 3", active: selectedDayPattern === "T3-T5-T7" || selectedDayPattern === "ALL", focus: "Lưng trên, Xô, Tay trước" },
                { day: "Thứ 4", active: selectedDayPattern === "T2-T4-T6" || selectedDayPattern === "ALL", focus: "Đùi trước, Mông, Bụng" },
                { day: "Thứ 5", active: selectedDayPattern === "T3-T5-T7" || selectedDayPattern === "ALL", focus: "Vai, Cẳng tay, Phục hồi" },
                { day: "Thứ 6", active: selectedDayPattern === "T2-T4-T6" || selectedDayPattern === "ALL", focus: "Đùi sau, Mông, Lưng dưới" },
                { day: "Thứ 7", active: selectedDayPattern === "ALL", focus: "Bắp chân & Cốt lõi" },
                { day: "Chủ nhật", active: false, focus: "Nghỉ ngơi & giãn cơ nhẹ" },
              ].map((row) => (
                <tr key={row.day}>
                  <td style={{ fontWeight: 500 }}>{row.day}</td>
                  <td>{row.active ? "Buổi tập" : "Nghỉ"}</td>
                  <td>{row.focus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ExerciseDetailModal
        item={detailExercise}
        onClose={() => setDetailExercise(null)}
        onAddToPlan={(picked) => {
          setDetailExercise(null);
          try {
            window.localStorage.setItem("gymai.atlas.selectedExercise", picked.nameVi);
          } catch {
            // ignore storage quota errors
          }
          setSearchQuery(picked.nameVi);
        }}
      />

      {/* Disclaimer Footer Note */}
      <div className="gymai-auth-notice" style={{ marginTop: 28, textAlign: "center" }}>
        Thư viện bài tập 57 động tác · 22 nhóm cơ · 13 dụng cụ tiếng Việt. Nội dung chỉ mang tính
        tham khảo tập luyện, không thay thế tư vấn y tế chuyên khoa.
      </div>
    </>
  );

  if (user?.role === "MEMBER") {
    return (
      <AppShell
        role="MEMBER"
        title="Thư viện & Lịch tập"
        subtitle="57 bài tập · 22 nhóm cơ · 13 dụng cụ & Lịch tập cá nhân A/B lưu trên trình duyệt."
      >
        {mainContent}
      
      <div style={{ marginTop: 20 }}><MemberEquipmentGuideCard /></div>
    </AppShell>
    );
  }

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <header className="gymai-landing-header">
        <div className="gymai-landing-header__inner">
          <Link to="/">
            <LogoWordmark size="md" />
          </Link>
          <nav className="gymai-landing-links">
            <Link to="/">Trang chủ</Link>
            <button type="button" className="gymai-btn gymai-btn--ghost gymai-btn--sm" onClick={() => setActiveTab("EXERCISES")}>
              Thư viện bài tập
            </button>
            <button type="button" className="gymai-btn gymai-btn--ghost gymai-btn--sm" onClick={() => setActiveTab("MUSCLES")}>
              Nhóm cơ
            </button>
            <button type="button" className="gymai-btn gymai-btn--ghost gymai-btn--sm" onClick={() => setActiveTab("EQUIPMENT")}>
              Dụng cụ
            </button>
            <button type="button" className="gymai-btn gymai-btn--ghost gymai-btn--sm" onClick={() => setActiveTab("GUIDES")}>
              Hướng dẫn
            </button>
            <button type="button" className="gymai-btn gymai-btn--ghost gymai-btn--sm" onClick={() => setActiveTab("SCHEDULES")}>
              Lịch tập
            </button>
          </nav>
          <div className="gymai-landing-actions">
            <button
              type="button"
              onClick={() => setCmdkOpen(true)}
              className="gymai-btn gymai-btn--secondary gymai-btn--sm"
              style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              aria-label={t("Tìm nhanh bài tập (Cmd/Ctrl+K)", "Quick search exercises (Cmd/Ctrl+K)")}
            >
              <span>{t("Tìm nhanh", "Quick Search")}</span>
              <kbd className="gymai-sidebar__cmdk-kbd">⌘K</kbd>
            </button>
            <LanguageToggle />
            <ThemeToggle />
            <Link to="/login">
              <Button variant="primary" size="sm">
                {t("Đăng nhập", "Sign in")}
              </Button>
            </Link>
          </div>
        </div>
      </header>
      <main style={{ flex: 1, maxWidth: 1200, width: "100%", margin: "0 auto", padding: "32px 24px 64px" }}>
        {mainContent}
      </main>
      <CommandPalette
        open={cmdkOpen}
        onOpenChange={setCmdkOpen}
        role={user?.role ?? "MEMBER"}
        onNavigate={(path) => {
          setCmdkOpen(false);
          navigate(path);
        }}
        onLogout={() => navigate("/login")}
      />
    </div>
  );
}
