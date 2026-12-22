import { useMemo, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { GYMFLOW_EQUIPMENT_CATALOG, type EquipmentGuideItem } from "./gymflowEquipmentCatalog";

export function MemberEquipmentGuideCard() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [activeItem, setActiveItem] = useState<EquipmentGuideItem | null>(
    GYMFLOW_EQUIPMENT_CATALOG[0] ?? null
  );

  const categories = useMemo(() => {
    const set = new Set<string>(["ALL"]);
    GYMFLOW_EQUIPMENT_CATALOG.forEach((item) => set.add(isEn ? item.categoryEn : item.categoryVi));
    return Array.from(set);
  }, [isEn]);

  const filtered = useMemo(() => {
    if (selectedCategory === "ALL") return GYMFLOW_EQUIPMENT_CATALOG;
    return GYMFLOW_EQUIPMENT_CATALOG.filter(
      (item) => (isEn ? item.categoryEn : item.categoryVi) === selectedCategory
    );
  }, [selectedCategory, isEn]);

  const current =
    activeItem && filtered.some((x) => x.key === activeItem.key)
      ? activeItem
      : filtered[0] ?? null;

  return (
    <section
      className="gymai-card"
      style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
            {isEn ? "Gym Equipment Usage & Safety Guide" : "Hướng dẫn sử dụng & an toàn dụng cụ tập luyện"}
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-secondary)" }}>
            {isEn
              ? "Adjustment steps, movement form, common mistakes, and safety notes."
              : "Cách chỉnh máy, tư thế chuẩn, lỗi hay gặp và lưu ý an toàn trước khi vào hiệp."}
          </p>
        </div>

        <div className="gymai-segmented" role="tablist" aria-label={isEn ? "Equipment groups" : "Nhóm dụng cụ"}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat}
              className={`gymai-segmented__btn ${selectedCategory === cat ? "on" : ""}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat === "ALL" ? (isEn ? "All" : "Tất cả") : cat}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {filtered.map((item) => {
          const isSelected = current?.key === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveItem(item)}
              style={{
                padding: "8px 14px",
                borderRadius: 8,
                border: "1px solid var(--border-subtle)",
                background: isSelected
                  ? "color-mix(in srgb, var(--brand-orange) 14%, transparent)"
                  : "transparent",
                color: "var(--text-primary)",
                fontSize: 13,
                fontWeight: isSelected ? 600 : 500,
                cursor: "pointer",
              }}
            >
              {isEn ? item.nameEn : item.nameVi}
            </button>
          );
        })}
      </div>

      {current && (
        <div
          style={{
            padding: 16,
            borderRadius: 10,
            border: "1px solid var(--border-subtle)",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
            <strong style={{ fontSize: 15, fontWeight: 600 }}>
              {isEn ? current.nameEn : current.nameVi}
            </strong>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
              {isEn ? current.categoryEn : current.categoryVi}
            </span>
          </div>
          <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>
            {isEn ? current.shortDescEn : current.shortDescVi}
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12, fontSize: 13 }}>
            <div>
              <strong style={{ display: "block", fontWeight: 600, marginBottom: 4 }}>
                {isEn ? "How to use" : "Cách sử dụng"}
              </strong>
              <span style={{ color: "var(--text-secondary)" }}>{current.usageGuideVi}</span>
            </div>
            <div>
              <strong style={{ display: "block", fontWeight: 600, marginBottom: 4 }}>
                {isEn ? "Adjustment" : "Cách điều chỉnh"}
              </strong>
              <span style={{ color: "var(--text-secondary)" }}>{current.adjustGuideVi}</span>
            </div>
            <div>
              <strong style={{ display: "block", fontWeight: 600, marginBottom: 4 }}>
                {isEn ? "Common mistakes" : "Lỗi thường gặp"}
              </strong>
              <span style={{ color: "var(--text-secondary)" }}>{current.commonMistakesVi}</span>
            </div>
            <div>
              <strong style={{ display: "block", fontWeight: 600, marginBottom: 4 }}>
                {isEn ? "Safety notes" : "Lưu ý an toàn"}
              </strong>
              <span style={{ color: "var(--text-secondary)" }}>{current.safetyNotesVi}</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
