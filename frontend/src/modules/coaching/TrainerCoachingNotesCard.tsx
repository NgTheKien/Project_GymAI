import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  EmptyState,
  SectionCard,
  StatusBadge,
} from "../../shared/ui/GymFlowPrimitives";
import { MemberSelectField } from "../../shared/ui/MemberSelectField";
import {
  coachingNoteApi,
  type CoachingCategory,
  type CoachingNoteListResponse,
  type CoachingPriority,
} from "./coachingNoteApi";

export function TrainerCoachingNotesCard({
  preselectedMemberId,
}: {
  preselectedMemberId?: number | null;
}) {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [data, setData] = useState<CoachingNoteListResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [memberId, setMemberId] = useState(preselectedMemberId ? String(preselectedMemberId) : "");
  const [exerciseName, setExerciseName] = useState("Barbell Squat");
  const [category, setCategory] = useState<CoachingCategory>("TECHNIQUE");
  const [priority, setPriority] = useState<CoachingPriority>("NORMAL");
  const [content, setContent] = useState("");

  useEffect(() => {
    if (preselectedMemberId) {
      setMemberId(String(preselectedMemberId));
    }
  }, [preselectedMemberId]);

  const load = useCallback(async () => {
    const res = await coachingNoteApi.listByTrainer();
    setData(res);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const mid = Number(memberId);
    if (!Number.isInteger(mid) || mid <= 0) {
      setErrorMsg(isEn ? "Please choose a member." : "Vui lòng chọn hội viên.");
      return;
    }
    if (!content.trim()) {
      setErrorMsg(isEn ? "Feedback content cannot be empty." : "Nội dung phản hồi không được để trống.");
      return;
    }

    setSaving(true);
    try {
      await coachingNoteApi.create({
        memberId: mid,
        exerciseName: exerciseName.trim() || "General",
        category,
        priority,
        content: content.trim(),
      });
      setContent("");
      await load();
    } catch {
      setErrorMsg(
        isEn
          ? "Failed to send note. Check permissions and selected member."
          : "Không gửi được ghi chú. Kiểm tra lại quyền HLV và hội viên đã chọn."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const ok = await coachingNoteApi.remove(id);
    if (ok) await load();
  };

  const items = data?.items ?? [];

  return (
    <SectionCard
      title={isEn ? "Send Technical Coaching Note" : "Gửi phản hồi kỹ thuật cho Hội viên"}
      subtitle={
        isEn
          ? "Select a member directly from the directory and track acknowledgement in real time."
          : "Chọn trực tiếp hội viên từ danh sách thật và theo dõi trạng thái đã tiếp thu."
      }
    >
      <form onSubmit={handleSubmit} className="gf-stack">
        <div className="gf-form-grid">
          <MemberSelectField
            value={memberId}
            onChange={setMemberId}
            label={isEn ? "Member" : "Hội viên"}
            placeholder={isEn ? "-- Select member --" : "-- Chọn hội viên --"}
          />
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Exercise" : "Bài tập"}</span>
            <input className="input" type="text" value={exerciseName} onChange={(e) => setExerciseName(e.target.value)} required />
          </label>
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Category" : "Phân loại"}</span>
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value as CoachingCategory)}>
              <option value="TECHNIQUE">{isEn ? "Technique" : "Kỹ thuật"}</option>
              <option value="LOAD_ADJUSTMENT">{isEn ? "Load Adjustment" : "Điều chỉnh tạ"}</option>
              <option value="RECOVERY">{isEn ? "Recovery" : "Phục hồi"}</option>
              <option value="POSTURE">{isEn ? "Posture" : "Tư thế"}</option>
            </select>
          </label>
          <label className="gf-field">
            <span className="gf-field__label">{isEn ? "Priority" : "Mức ưu tiên"}</span>
            <select className="select" value={priority} onChange={(e) => setPriority(e.target.value as CoachingPriority)}>
              <option value="NORMAL">{isEn ? "Normal" : "Bình thường"}</option>
              <option value="HIGH">{isEn ? "High" : "Ưu tiên cao"}</option>
            </select>
          </label>
        </div>

        <div className="gf-inline-row">
          <input
            className="input"
            style={{ flex: "1 1 280px" }}
            placeholder={
              isEn
                ? "Enter specific technical cue (e.g. control 3s eccentric, keep chest up)..."
                : "Nhập lưu ý kỹ thuật cụ thể (vd: kiểm soát nhịp hạ 3 giây, giữ ngực mở)..."
            }
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
          />
          <button type="submit" disabled={saving} className="gf-btn gf-btn--primary">
            {saving ? (isEn ? "Sending..." : "Đang gửi...") : isEn ? "Send note" : "Gửi ghi chú"}
          </button>
        </div>

        {errorMsg && <p className="gf-error-text">{errorMsg}</p>}
      </form>

      {items.length === 0 ? (
        <EmptyState
          title={isEn ? "No notes sent yet" : "Chưa gửi ghi chú nào"}
          description={isEn ? "Sent coaching notes will be tracked here." : "Danh sách ghi chú kỹ thuật đã gửi sẽ hiển thị tại đây."}
        />
      ) : (
        <div className="gymai-table-wrap">
          <table className="gymai-table">
            <thead>
              <tr>
                <th>{isEn ? "Member" : "Hội viên"}</th>
                <th>{isEn ? "Exercise" : "Bài tập"}</th>
                <th>{isEn ? "Content" : "Nội dung"}</th>
                <th>{isEn ? "Status" : "Trạng thái"}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.slice(0, 8).map((row) => (
                <tr key={row.id}>
                  <td style={{ fontWeight: 500 }}>{row.memberName}</td>
                  <td>{row.exerciseName}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{row.content}</td>
                  <td>
                    <StatusBadge tone={row.acknowledgedAt ? "ok" : "warn"}>
                      {row.acknowledgedAt
                        ? isEn ? "Applied" : "Đã tiếp thu"
                        : isEn ? "Pending" : "Chưa xem"}
                    </StatusBadge>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <button
                      type="button"
                      className="gf-btn gf-btn--sm gf-btn--danger"
                      onClick={() => void handleDelete(row.id)}
                    >
                      {isEn ? "Delete" : "Xóa"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  );
}
