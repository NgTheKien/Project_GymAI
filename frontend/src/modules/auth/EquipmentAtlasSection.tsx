import { Link } from "react-router-dom";
import {
  ATLAS_EXERCISES,
  countExercisesForEquipment,
  EQUIPMENT_LIST,
  MUSCLE_GROUPS,
} from "../atlas/trainingAtlasData";

export function EquipmentAtlasSection() {
  return (
    <section
      id="dung-cu"
      style={{
        maxWidth: 1200,
        width: "100%",
        margin: "0 auto",
        padding: "24px 24px 72px",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 16,
          marginBottom: 28,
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
              marginBottom: 8,
            }}
          >
            Thư viện Dụng cụ &amp; Giải phẫu · {ATLAS_EXERCISES.length} bài tập ·{" "}
            {MUSCLE_GROUPS.length} nhóm cơ · {EQUIPMENT_LIST.length} dụng cụ
          </div>
          <h2
            style={{
              margin: "0 0 8px",
              fontSize: "clamp(24px, 3.2vw, 36px)",
              fontWeight: 600,
              letterSpacing: "-0.03em",
            }}
          >
            Khám phá đầy đủ 13 loại dụng cụ tập Gym
          </h2>
          <p
            style={{
              margin: 0,
              fontSize: 15,
              color: "var(--text-secondary)",
              maxWidth: 680,
              lineHeight: 1.6,
            }}
          >
            Chọn bất kỳ dụng cụ nào bên dưới để xem danh sách bài tập tương ứng, bản đồ giải phẫu
            22 nhóm cơ và lưu lịch tập A/B miễn phí trên trình duyệt.
          </p>
        </div>

        <Link
          to="/atlas"
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: "var(--brand-orange-light)",
          }}
        >
          Mở toàn bộ Thư viện 57 bài tập →
        </Link>
      </div>

      <div className="gymai-atlas-grid">
        {EQUIPMENT_LIST.map((item) => (
          <Link
            key={item.id}
            to={`/atlas?equipment=${item.id}`}
            className="gymai-atlas-card"
          >
            <div className="gymai-atlas-card__top">
              <span className="gymai-atlas-card__tag">{item.name}</span>
              <span className="gymai-atlas-card__badge tabular-nums">
                {countExercisesForEquipment(item.id)} bài tập
              </span>
            </div>
            <p className="gymai-atlas-card__desc">{item.description}</p>
            <div className="gymai-atlas-card__rule">An toàn: {item.safetyNote}</div>
          </Link>
        ))}
      </div>
    </section>
  );
}
