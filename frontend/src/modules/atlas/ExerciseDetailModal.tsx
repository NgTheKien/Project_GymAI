import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "../../shared/components/Button";
import { GymFlowMuscleMap } from "./GymFlowMuscleMap";
import type { MuscleGroupId } from "./trainingAtlasData";

export interface AtlasExerciseDetailItem {
  id: string;
  nameVi: string;
  nameEn: string;
  muscleLabel: string;
  muscleGroupId?: MuscleGroupId | null;
  equipmentLabel: string;
  levelLabel: string;
  locationLabel?: string;
  setsRepsHint?: string;
  description?: string;
  steps: string[];
  commonMistakes?: string;
  safetyNotes?: string;
  mediaStartUrl?: string | null;
  mediaEndUrl?: string | null;
  gifUrl?: string | null;
  kbCode?: string | null;
}

export function ExerciseDetailModal({
  item,
  onClose,
  onAddToPlan,
}: {
  item: AtlasExerciseDetailItem | null;
  onClose: () => void;
  onAddToPlan?: (item: AtlasExerciseDetailItem) => void;
}) {
  const [frame, setFrame] = useState<0 | 1>(0);

  useEffect(() => {
    setFrame(0);
  }, [item?.id]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, onClose]);

  if (!item) return null;

  const activeImg = item.gifUrl
    ? item.gifUrl
    : frame === 1 && item.mediaEndUrl
      ? item.mediaEndUrl
      : item.mediaStartUrl;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.nameVi}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 980,
        background: "rgba(0, 0, 0, 0.65)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        className="gymai-card"
        style={{
          width: "min(920px, 100%)",
          maxHeight: "90vh",
          overflowY: "auto",
          padding: 24,
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 16,
          }}
        >
          <div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
              <span className="gymai-chip gymai-chip--info">{item.levelLabel}</span>
              <span className="gymai-chip">{item.muscleLabel}</span>
              <span className="gymai-chip">{item.equipmentLabel}</span>
            </div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 600 }}>{item.nameVi}</h2>
            {item.nameEn && item.nameEn !== item.nameVi && (
              <div style={{ fontSize: 14, color: "var(--text-muted)", marginTop: 2 }}>
                {item.nameEn}
              </div>
            )}
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Đóng
          </Button>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 20,
            alignItems: "start",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div
              style={{
                height: 240,
                borderRadius: 8,
                background: "#ffffff",
                border: "1px solid var(--border-subtle)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
              }}
            >
              {activeImg ? (
                <img
                  src={activeImg}
                  alt={item.nameVi}
                  style={{ width: "100%", height: "100%", objectFit: "contain" }}
                />
              ) : (
                <span style={{ fontSize: 14, color: "#6b7280" }}>Chưa có ảnh minh họa</span>
              )}
            </div>

            {!item.gifUrl && item.mediaStartUrl && item.mediaEndUrl && (
              <div className="gymai-segmented" role="tablist" aria-label="Tư thế động tác">
                <button
                  type="button"
                  role="tab"
                  aria-selected={frame === 0}
                  className={`gymai-segmented__btn ${frame === 0 ? "gymai-segmented__btn--active" : ""}`}
                  onClick={() => setFrame(0)}
                >
                  Bắt đầu
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={frame === 1}
                  className={`gymai-segmented__btn ${frame === 1 ? "gymai-segmented__btn--active" : ""}`}
                  onClick={() => setFrame(1)}
                >
                  Kết thúc
                </button>
              </div>
            )}

            {item.muscleGroupId && (
              <GymFlowMuscleMap
                selectedMuscle={item.muscleGroupId}
                onSelectMuscle={() => {}}
              />
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {item.description && (
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "var(--text-secondary)" }}>
                {item.description}
              </p>
            )}

            <div className="gymai-table-wrap">
              <table className="gymai-table">
                <tbody>
                  <tr>
                    <td style={{ fontWeight: 500, width: 140 }}>Nhóm cơ chính</td>
                    <td>{item.muscleLabel}</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 500 }}>Dụng cụ</td>
                    <td>{item.equipmentLabel}</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 500 }}>Địa điểm</td>
                    <td>{item.locationLabel ?? "Phòng gym / Tại nhà"}</td>
                  </tr>
                  {item.setsRepsHint && (
                    <tr>
                      <td style={{ fontWeight: 500 }}>Liều gợi ý</td>
                      <td className="tabular-nums">{item.setsRepsHint}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Các bước thực hiện</h3>
              <ol style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6, fontSize: 14, lineHeight: 1.5 }}>
                {item.steps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>

            {item.commonMistakes && (
              <div
                style={{
                  padding: 12,
                  borderRadius: 8,
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border-subtle)",
                  fontSize: 13.5,
                  lineHeight: 1.5,
                }}
              >
                <strong style={{ fontWeight: 600 }}>Lỗi hay gặp cần tránh:</strong> {item.commonMistakes}
              </div>
            )}

            {item.safetyNotes && (
              <div
                style={{
                  padding: 12,
                  borderRadius: 8,
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border-subtle)",
                  fontSize: 13.5,
                  lineHeight: 1.5,
                }}
              >
                <strong style={{ fontWeight: 600 }}>Lưu ý an toàn:</strong> {item.safetyNotes}
              </div>
            )}

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", paddingTop: 4 }}>
              {onAddToPlan && (
                <Button type="button" variant="primary" size="sm" onClick={() => onAddToPlan(item)}>
                  Thêm vào lịch tập
                </Button>
              )}
              {item.kbCode && (
                <Link to={`/member/video?exerciseCode=${item.kbCode}`}>
                  <Button type="button" variant="secondary" size="sm">
                    Phân tích video bài này
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
