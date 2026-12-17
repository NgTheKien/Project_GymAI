import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  coachingNoteApi,
  type CoachingCategory,
  type CoachingNoteListResponse,
  type CoachingPriority,
} from "./coachingNoteApi";

export function TrainerCoachingNotesCard() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [data, setData] = useState<CoachingNoteListResponse | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [memberId, setMemberId] = useState("1");
  const [exerciseName, setExerciseName] = useState("Barbell Squat");
  const [category, setCategory] = useState<CoachingCategory>("TECHNIQUE");
  const [priority, setPriority] = useState<CoachingPriority>("NORMAL");
  const [content, setContent] = useState("");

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
      setErrorMsg(isEn ? "Valid Member ID is required." : "Vui lòng nhập mã hội viên hợp lệ.");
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
          ? "Failed to send note. Check Member ID and login permissions."
          : "Không gửi được ghi chú. Kiểm tra lại mã hội viên và quyền đăng nhập."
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
    <section
      className="gymai-card"
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div>
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
          {isEn ? "Send Technical Coaching Note (DB)" : "Gửi phản hồi kỹ thuật cho Hội viên (DB)"}
        </h2>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
          {isEn
            ? "Notes appear directly on the member's workout page and track acknowledgement."
            : "Ghi chú hiển thị trực tiếp trên trang tập luyện của hội viên và theo dõi trạng thái tiếp thu."}
        </p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="gf-inline-grid">
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Member ID" : "Mã hội viên (ID)"}</span>
            <input className="input" type="number" value={memberId} onChange={(e) => setMemberId(e.target.value)} required />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Exercise" : "Bài tập"}</span>
            <input className="input" type="text" value={exerciseName} onChange={(e) => setExerciseName(e.target.value)} required />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Category" : "Phân loại"}</span>
            <select className="select" value={category} onChange={(e) => setCategory(e.target.value as CoachingCategory)}>
              <option value="TECHNIQUE">{isEn ? "Technique" : "Kỹ thuật"}</option>
              <option value="LOAD_ADJUSTMENT">{isEn ? "Load Adjustment" : "Điều chỉnh tạ"}</option>
              <option value="RECOVERY">{isEn ? "Recovery" : "Phục hồi"}</option>
              <option value="POSTURE">{isEn ? "Posture" : "Tư thế"}</option>
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "var(--text-muted)" }}>
            <span>{isEn ? "Priority" : "Mức ưu tiên"}</span>
            <select className="select" value={priority} onChange={(e) => setPriority(e.target.value as CoachingPriority)}>
              <option value="NORMAL">{isEn ? "Normal" : "Bình thường"}</option>
              <option value="HIGH">{isEn ? "High" : "Ưu tiên cao"}</option>
            </select>
          </label>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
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
          <button
            type="submit"
            disabled={saving}
            className="gymai-btn gymai-btn--primary"
            style={{ minHeight: 38, padding: "0 16px", borderRadius: 8, fontWeight: 500, cursor: "pointer" }}
          >
            {saving ? (isEn ? "Sending..." : "Đang gửi...") : isEn ? "Send note" : "Gửi ghi chú"}
          </button>
        </div>

        {errorMsg && <p style={{ margin: 0, fontSize: 13, color: "#dc2626" }}>{errorMsg}</p>}
      </form>

      {items.length > 0 && (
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
                  <td style={{ fontSize: 12, fontWeight: 500 }}>
                    {row.acknowledgedAt
                      ? isEn ? "Applied" : "Đã tiếp thu"
                      : isEn ? "Pending" : "Chưa xem"}
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <button type="button" className="gf-pill-btn" onClick={() => void handleDelete(row.id)}>
                      {isEn ? "Delete" : "Xóa"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
