import { memberPreferenceApi } from "./memberPreferenceApi";
import { useEffect, useMemo, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { SectionCard, StatusBadge } from "../../shared/ui/GymFlowPrimitives";
import {
  buildHalfHourOptions,
  copySlotsToDays,
  createEmptyWeeklySlots,
  DAYS_OF_WEEK,
  MAX_SLOTS_PER_DAY,
  PREFERRED_SLOTS_STORAGE_KEY,
  toggleDaySlot,
  type DayKey,
} from "./preferredHours";

const WEEKDAYS: DayKey[] = ["MON", "TUE", "WED", "THU", "FRI"];
const ALL_DAYS: DayKey[] = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

function loadInitialSlots(): Record<DayKey, string[]> {
  const base = createEmptyWeeklySlots();
  if (typeof window === "undefined") return base;
  try {
    const raw = window.localStorage.getItem(PREFERRED_SLOTS_STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Record<DayKey, string[]>>;
    for (const d of ALL_DAYS) {
      if (Array.isArray(parsed[d])) {
        base[d] = parsed[d]!.slice(0, MAX_SLOTS_PER_DAY);
      }
    }
  } catch {
    // ignore storage parse error
  }
  return base;
}

export function MemberPreferredHoursCard() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [selectedDay, setSelectedDay] = useState<DayKey>("MON");
  const [weekly, setWeekly] = useState<Record<DayKey, string[]>>(loadInitialSlots);
  const [savedNotice, setSavedNotice] = useState(false);
  const [serverSynced, setServerSynced] = useState(false);

  const timeOptions = useMemo(() => buildHalfHourOptions(5, 22), []);
  const daySlots = weekly[selectedDay] ?? [];

  useEffect(() => {
    let active = true;
    memberPreferenceApi.getPreferredSlots().then((remote) => {
      if (!active || !remote) return;
      setWeekly((prev) => ({ ...prev, ...remote }));
      setServerSynced(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(PREFERRED_SLOTS_STORAGE_KEY, JSON.stringify(weekly));
      memberPreferenceApi.savePreferredSlots(weekly).then((ok) => { if (ok) setServerSynced(true); });
    } catch {
      // ignore storage quota errors
    }
  }, [weekly]);

  const handleToggle = (slot: string) => {
    setSavedNotice(false);
    setWeekly((prev) => ({
      ...prev,
      [selectedDay]: toggleDaySlot(prev[selectedDay] ?? [], slot, MAX_SLOTS_PER_DAY),
    }));
  };

  const handleCopyWeekdays = () => {
    setWeekly((prev) => copySlotsToDays(prev, selectedDay, WEEKDAYS));
    setSavedNotice(true);
  };

  const handleCopyAllWeek = () => {
    setWeekly((prev) => copySlotsToDays(prev, selectedDay, ALL_DAYS));
    setSavedNotice(true);
  };

  const handleClearDay = () => {
    setSavedNotice(false);
    setWeekly((prev) => ({ ...prev, [selectedDay]: [] }));
  };

  return (
    <SectionCard
      title={isEn ? "Preferred Weekly Training Hours" : "Khung giờ tập mong muốn trong tuần"}
      subtitle={
        isEn
          ? `Select up to ${MAX_SLOTS_PER_DAY} slots (30-min steps, 05:00–22:00) per day.`
          : `Chọn tối đa ${MAX_SLOTS_PER_DAY} khung giờ (bước 30 phút, 05:00–22:00) cho từng ngày.`
      }
      actions={
        <StatusBadge tone={serverSynced ? "ok" : "neutral"} dot={false}>
          {daySlots.length}/{MAX_SLOTS_PER_DAY} {isEn ? "slots" : "khung"}
          {serverSynced ? (isEn ? " · Synced" : " · Đã đồng bộ") : ""}
        </StatusBadge>
      }
    >

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }} role="tablist" aria-label={isEn ? "Days of week" : "Ngày trong tuần"}>
        {DAYS_OF_WEEK.map((d) => {
          const isSelected = selectedDay === d.key;
          const count = (weekly[d.key] ?? []).length;
          return (
            <button
              key={d.key}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setSelectedDay(d.key);
                setSavedNotice(false);
              }}
              style={{
                padding: "8px 12px",
                borderRadius: 8,
                border: "1px solid var(--border-subtle)",
                background: isSelected
                  ? "color-mix(in srgb, var(--brand-orange, #ff5a1f) 14%, transparent)"
                  : "transparent",
                color: "var(--text-primary)",
                fontSize: 13,
                fontWeight: isSelected ? 600 : 500,
                cursor: "pointer",
                transition: "opacity 180ms ease-out, transform 180ms ease-out, background-color 180ms ease-out",
              }}
            >
              <span>{isEn ? d.en : d.vi}</span>
              {count > 0 && (
                <span className="tabular-nums" style={{ marginLeft: 6, fontSize: 11, color: "var(--text-muted)" }}>
                  ({count})
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {[
          {
            key: "MORNING",
            labelVi: "Sáng (05:00–11:30)",
            labelEn: "Morning (05:00–11:30)",
            slots: timeOptions.filter((s) => Number(s.slice(0, 2)) < 12),
          },
          {
            key: "AFTERNOON",
            labelVi: "Chiều (12:00–17:30)",
            labelEn: "Afternoon (12:00–17:30)",
            slots: timeOptions.filter((s) => {
              const h = Number(s.slice(0, 2));
              return h >= 12 && h < 18;
            }),
          },
          {
            key: "EVENING",
            labelVi: "Tối (18:00–22:00)",
            labelEn: "Evening (18:00–22:00)",
            slots: timeOptions.filter((s) => Number(s.slice(0, 2)) >= 18),
          },
        ].map((group) => (
          <div key={group.key} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
              {isEn ? group.labelEn : group.labelVi}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {group.slots.map((slot) => {
                const active = daySlots.includes(slot);
                const disabled = !active && daySlots.length >= MAX_SLOTS_PER_DAY;
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleToggle(slot)}
                    className="tabular-nums"
                    style={{
                      padding: "6px 10px",
                      borderRadius: 6,
                      border: "1px solid var(--border-subtle)",
                      background: active
                        ? "color-mix(in srgb, var(--brand-orange, #ff5a1f) 16%, transparent)"
                        : "transparent",
                      color: active ? "var(--text-primary)" : "var(--text-secondary)",
                      fontSize: 12,
                      fontWeight: active ? 600 : 400,
                      opacity: disabled ? 0.45 : 1,
                      cursor: disabled ? "not-allowed" : "pointer",
                      transition: "opacity 180ms ease-out, transform 180ms ease-out, background-color 180ms ease-out",
                    }}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", paddingTop: 4, borderTop: "1px solid var(--border-subtle)" }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleCopyWeekdays}
            style={{
              padding: "6px 12px",
              borderRadius: 8,
              border: "1px solid var(--border-subtle)",
              background: "transparent",
              color: "var(--text-primary)",
              fontSize: 12,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            {isEn ? "Copy to Mon–Fri" : "Sao chép sang T2–T6"}
          </button>
          <button
            type="button"
            onClick={handleCopyAllWeek}
            style={{
              padding: "6px 12px",
              borderRadius: 8,
              border: "1px solid var(--border-subtle)",
              background: "transparent",
              color: "var(--text-primary)",
              fontSize: 12,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            {isEn ? "Copy to full week" : "Sao chép cả tuần"}
          </button>
          <button
            type="button"
            onClick={handleClearDay}
            style={{
              padding: "6px 12px",
              borderRadius: 8,
              border: "1px solid var(--border-subtle)",
              background: "transparent",
              color: "var(--text-secondary)",
              fontSize: 12,
              fontWeight: 400,
              cursor: "pointer",
            }}
          >
            {isEn ? "Clear day" : "Xóa ngày này"}
          </button>
        </div>

        <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
          {savedNotice
            ? isEn
              ? "Updated & saved locally."
              : "Đã cập nhật và lưu trên trình duyệt."
            : daySlots.length > 0
              ? `${isEn ? "Selected" : "Đã chọn"}: ${daySlots.join(", ")}`
              : isEn
                ? "No slot selected for this day"
                : "Chưa chọn khung giờ cho ngày này"}
        </span>
      </div>
    </SectionCard>
  );
}
