import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { SlidingNumber } from "../../shared/ui/MotionPrimitives";
import { calculateEpley1RM, formatViKg } from "../auth/StrengthCalculator";
import type { WorkoutExerciseCode } from "./workoutApi";

export interface ParsedInlineWorkout {
  exercise: WorkoutExerciseCode;
  exerciseLabel: string;
  weightKg: number;
  sets: number;
  reps: number;
  rpe: number;
}

const EXERCISE_DISPLAY: Record<WorkoutExerciseCode, string> = {
  SQUAT: "Squat",
  BENCH_PRESS: "Bench Press",
  DEADLIFT: "Deadlift",
};

export function parseQuickWorkoutSentence(input: string): ParsedInlineWorkout | null {
  const raw = input.trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();

  let exercise: WorkoutExerciseCode = "SQUAT";
  if (lower.includes("bench") || lower.includes("đẩy ngực") || lower.includes("ngực")) {
    exercise = "BENCH_PRESS";
  } else if (lower.includes("deadlift") || lower.includes("kéo tạ")) {
    exercise = "DEADLIFT";
  }

  const weightMatch = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:kg|ký|ki|kilo)/i);
  const setsMatch = raw.match(/(\d+)\s*(?:hiệp|set|sets|x|×)/i);
  const repsMatch =
    raw.match(/(?:x|×)\s*(\d+)/i) ?? raw.match(/(\d+)\s*(?:cái|lần|rep|reps)/i);
  const rpeMatch = raw.match(/rpe\s*(\d+(?:[.,]\d+)?)/i);

  const weightKg = weightMatch ? Number(weightMatch[1].replace(",", ".")) : 0;
  const sets = setsMatch ? Math.max(1, Math.min(12, Number(setsMatch[1]))) : 3;
  const reps = repsMatch ? Math.max(1, Math.min(30, Number(repsMatch[1]))) : 5;
  const rpe = rpeMatch ? Math.max(5, Math.min(10, Number(rpeMatch[1].replace(",", ".")))) : 8;

  if (!Number.isFinite(weightKg) || weightKg <= 0) return null;

  return {
    exercise,
    exerciseLabel: EXERCISE_DISPLAY[exercise],
    weightKg,
    sets,
    reps,
    rpe,
  };
}

export interface InlineLogChipsProps {
  text: string;
  onChangeText?: (nextText: string) => void;
  onApplyParsed?: (parsed: ParsedInlineWorkout) => void;
}

export function InlineLogChips({ text, onChangeText, onApplyParsed }: InlineLogChipsProps) {
  const { locale, t } = useLocale();
  const reduced = useReducedMotion();
  const parsed = parseQuickWorkoutSentence(text);
  const [editingField, setEditingField] = useState<"weight" | "sets" | "reps" | null>(null);
  const [draftValue, setDraftValue] = useState<string>("");

  if (!parsed) return null;

  const est1Rm = calculateEpley1RM(parsed.weightKg, parsed.reps);

  const commitChange = (patch: Partial<ParsedInlineWorkout>) => {
    const next: ParsedInlineWorkout = { ...parsed, ...patch };
    const nextText =
      locale === "en"
        ? `${next.exerciseLabel} ${next.weightKg}kg ${next.sets} sets ${next.reps} reps RPE ${next.rpe}`
        : `${next.exerciseLabel} ${next.weightKg}kg ${next.sets} hiệp ${next.reps} cái RPE ${next.rpe}`;
    onChangeText?.(nextText);
    onApplyParsed?.(next);
  };

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-wrap items-center gap-2"
      aria-label={t("Thẻ dữ liệu tách tự động (bấm để sửa nhanh)", "Auto-parsed inline chips (click to edit)")}
    >
        {/* Exercise chip */}
        <span
          className="inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium"
          style={{
            background: "var(--bg-surface)",
            borderColor: "var(--border-hairline)",
            color: "var(--ink-primary)",
          }}
        >
          {parsed.exerciseLabel}
        </span>

        {/* Inline editable Weight chip */}
        {editingField === "weight" ? (
          <input
            type="number"
            min={5}
            max={400}
            step={2.5}
            autoFocus
            value={draftValue}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setDraftValue(e.target.value)}
            aria-label={t("Sửa mức tạ (kg)", "Edit weight (kg)")}
            onBlur={() => {
              const v = Number(draftValue);
              if (Number.isFinite(v) && v > 0) commitChange({ weightKg: v });
              setEditingField(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.currentTarget as HTMLInputElement).blur();
              if (e.key === "Escape") setEditingField(null);
            }}
            className="tabular-nums rounded-md border px-2 py-0.5 text-xs font-medium"
            style={{
              width: 72,
              minHeight: 28,
              background: "var(--bg-surface)",
              borderColor: "var(--focus-ring)",
              color: "var(--ink-primary)",
            }}
          />
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDraftValue(String(parsed.weightKg));
              setEditingField("weight");
            }}
            title={t("Bấm để sửa mức tạ", "Click to edit weight")}
            className="tabular-nums inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer"
            style={{
              minHeight: 28,
              background: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--ink-primary)",
            }}
          >
            {formatViKg(parsed.weightKg, locale)}
          </button>
        )}

        {/* Inline editable Sets x Reps chip */}
        {editingField === "reps" ? (
          <input
            type="number"
            min={1}
            max={30}
            step={1}
            autoFocus
            value={draftValue}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setDraftValue(e.target.value)}
            aria-label={t("Sửa số rep", "Edit reps")}
            onBlur={() => {
              const v = Number(draftValue);
              if (Number.isFinite(v) && v >= 1) commitChange({ reps: Math.round(v) });
              setEditingField(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.currentTarget as HTMLInputElement).blur();
              if (e.key === "Escape") setEditingField(null);
            }}
            className="tabular-nums rounded-md border px-2 py-0.5 text-xs font-medium"
            style={{
              width: 60,
              minHeight: 28,
              background: "var(--bg-surface)",
              borderColor: "var(--focus-ring)",
              color: "var(--ink-primary)",
            }}
          />
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDraftValue(String(parsed.reps));
              setEditingField("reps");
            }}
            title={t("Bấm để sửa số rep", "Click to edit reps")}
            className="tabular-nums inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer"
            style={{
              minHeight: 28,
              background: "var(--bg-surface)",
              borderColor: "var(--border-strong)",
              color: "var(--ink-primary)",
            }}
          >
            {parsed.sets}×{parsed.reps}
          </button>
        )}

        {/* Live Epley 1RM pill */}
        <span
          className="tabular-nums inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold"
          style={{
            background: "var(--brand-pine-soft)",
            color: "var(--brand-pine)",
          }}
        >
          <span>1RM</span>
          <SlidingNumber
            value={est1Rm}
            decimals={1}
            decimalSeparator={locale === "en" ? "." : ","}
            unit=" kg"
          />
        </span>
      </motion.div>
  );
}
