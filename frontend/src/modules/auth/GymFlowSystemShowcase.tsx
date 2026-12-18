import { useState } from "react";
import { Link } from "react-router-dom";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  SectionCard,
  SegmentedTabs,
  StatTile,
  StatusBadge,
} from "../../shared/ui/GymFlowPrimitives";

type ShowcaseRole = "MEMBER" | "TRAINER" | "ADMIN";

interface RoleSpotlight {
  role: ShowcaseRole;
  tabVi: string;
  tabEn: string;
  badgeVi: string;
  badgeEn: string;
  summaryVi: string;
  summaryEn: string;
  metrics: Array<{
    labelVi: string;
    labelEn: string;
    value: string;
    hintVi: string;
    hintEn: string;
    tone: "neutral" | "accent" | "ok" | "warn";
  }>;
  highlightsVi: string[];
  highlightsEn: string[];
  ctaTo: string;
  ctaVi: string;
  ctaEn: string;
}

const ROLE_SPOTLIGHTS: Record<ShowcaseRole, RoleSpotlight> = {
  MEMBER: {
    role: "MEMBER",
    tabVi: "Hội viên (Member)",
    tabEn: "Member Space",
    badgeVi: "Tập luyện & AI Pose 33 khớp",
    badgeEn: "Training & 33-Joint AI Pose",
    summaryVi:
      "Phân tích tư thế và video trực tiếp trên trình duyệt (không tải video gốc lên máy chủ), theo dõi 1RM Epley, BMI chuẩn châu Á WHO WPRO, mỡ cơ thể Deurenberg và điểm sẵn sàng hằng ngày.",
    summaryEn:
      "Client-side posture & video biomechanics analysis (zero raw video upload), Epley 1RM tracking, WHO WPRO Asian BMI, Deurenberg body fat, and daily readiness scoring.",
    metrics: [
      { labelVi: "Squat · Góc gối mục tiêu", labelEn: "Squat · Target Knee Angle", value: "≤ 90°", hintVi: "Đạt chuẩn chiều sâu", hintEn: "Parallel depth target", tone: "accent" },
      { labelVi: "Bench · Góc khuỷu tay", labelEn: "Bench · Target Elbow Angle", value: "75°–85°", hintVi: "Kiểm soát vai an toàn", hintEn: "Shoulder-safe path", tone: "ok" },
      { labelVi: "Deadlift · Độ nghiêng thân", labelEn: "Deadlift · Max Torso Lean", value: "≤ 45°", hintVi: "Giữ cột sống trung lập", hintEn: "Neutral spine guard", tone: "warn" },
      { labelVi: "Ngưỡng phục hồi Deload", labelEn: "Deload Readiness Cutoff", value: "< 55/100", hintVi: "Tự động cảnh báo giảm tải", hintEn: "Auto recovery alert", tone: "neutral" },
    ],
    highlightsVi: [
      "Nhật ký tập tiếng Việt tự nhiên tự tính 1RM Epley & gợi ý tăng +2.5 kg",
      "Kho 1.285 bài tập chuẩn sinh cơ học kèm bản đồ nhóm cơ trực quan",
      "Giáo án mẫu đa bài tập + đồng hồ nghỉ giữa hiệp cố định góc trái",
    ],
    highlightsEn: [
      "Natural-language workout journal with Epley 1RM & +2.5 kg auto-progression",
      "1,285 biomechanical exercises with interactive muscle map",
      "Reusable workout templates with non-overlapping sticky rest timer",
    ],
    ctaTo: "/login",
    ctaVi: "Trải nghiệm với tài khoản Hội viên",
    ctaEn: "Try with Member Demo Account",
  },
  TRAINER: {
    role: "TRAINER",
    tabVi: "Huấn luyện viên (PT)",
    tabEn: "Trainer Workspace",
    badgeVi: "Duyệt kỹ thuật & Radar cảnh báo",
    badgeEn: "Form Review & Risk Radar",
    summaryVi:
      "Theo dõi sát hội viên được phân công bằng Radar phục hồi & bỏ tập, phát lại khung xương 2D từng nhịp tập, so sánh 2 buổi tập song song và gắn nhãn ẩn danh chuẩn hóa AI.",
    summaryEn:
      "Monitor assigned members via readiness & missed-workout radar, replay 2D skeletons rep-by-rep, compare two sessions side-by-side, and submit blind evaluation labels.",
    metrics: [
      { labelVi: "Khung xương 2D", labelEn: "2D Skeleton Replay", value: "33 khớp", hintVi: "Đối chiếu từng nhịp rep", hintEn: "Per-rep fault markers", tone: "accent" },
      { labelVi: "So sánh 2 buổi tập", labelEn: "Dual Session Compare", value: "Δ Điểm / Lỗi", hintVi: "Đo tiến bộ góc khớp", hintEn: "Track ROM & form gain", tone: "ok" },
      { labelVi: "Gắn nhãn mù đôi", labelEn: "Blind Consensus", value: "Inter-Rater", hintVi: "Tổng hợp nhãn chuẩn đa số", hintEn: "Majority-vote ground truth", tone: "warn" },
      { labelVi: "Ghi chú kỹ thuật", labelEn: "Coaching Notes", value: "2 chiều", hintVi: "Xác nhận tiếp thu trực tiếp", hintEn: "Member acknowledgement", tone: "neutral" },
    ],
    highlightsVi: [
      "Radar cảnh báo tự động đánh dấu hội viên điểm sẵn sàng < 55 hoặc bỏ tập ≥ 7 ngày",
      "Cách ly phân quyền chặt: HLV chỉ thao tác trên hội viên được phân công",
      "Gửi ghi chú kỹ thuật ưu tiên cao trực tiếp từ bảng Radar sang hội viên",
    ],
    highlightsEn: [
      "Automatic radar flags members with readiness < 55 or ≥ 7 days without a workout",
      "Strict trainer-member isolation prevents cross-trainer access",
      "Send high-priority technique cues straight from the radar view",
    ],
    ctaTo: "/login",
    ctaVi: "Trải nghiệm với tài khoản PT",
    ctaEn: "Try with Trainer Demo Account",
  },
  ADMIN: {
    role: "ADMIN",
    tabVi: "Quản trị (Admin)",
    tabEn: "Admin Governance",
    badgeVi: "Kho KB & AI Telemetry",
    badgeEn: "KB CMS & AI Telemetry",
    summaryVi:
      "Quản lý tài khoản & phân công PT, tinh chỉnh trực tiếp ngưỡng góc khớp của Rule Engine, giám sát độ trễ/fallback AI Orchestrator và tra cứu nhật ký kiểm toán xuất CSV.",
    summaryEn:
      "Manage users & PT assignments, tune live Rule Engine joint-angle thresholds, monitor AI Orchestrator latency/fallback rates, and export audit logs to CSV.",
    metrics: [
      { labelVi: "Độ chính xác AI", labelEn: "Rule Engine Eval", value: "P / R / F1", hintVi: "Đo trên tập Eval Set thật", hintEn: "Live Eval Set metrics", tone: "accent" },
      { labelVi: "Kho kiến thức CMS", labelEn: "KB Rules CMS", value: "1.285 bài", hintVi: "Sửa ngưỡng góc & cue VI/EN", hintEn: "Live angles & cues", tone: "ok" },
      { labelVi: "AI Telemetry", labelEn: "AI Telemetry", value: "ms / %", hintVi: "Theo dõi độ trễ & fallback", hintEn: "Latency & fallback rate", tone: "warn" },
      { labelVi: "Kiểm toán hệ thống", labelEn: "System Audit", value: "UTF-8 CSV", hintVi: "Phân trang & lọc mức độ", hintEn: "Paginated severity log", tone: "neutral" },
    ],
    highlightsVi: [
      "Mọi chỉnh sửa ngưỡng góc khớp và phân công đều tự động lưu vết kiểm toán",
      "Giám sát tỷ lệ fallback và độ trễ trung bình từng tính năng của Gemini Orchestrator",
      "Kiểm soát khóa/mở tài khoản và đưa video vào tập đánh giá chuẩn AI",
    ],
    highlightsEn: [
      "Every threshold update and assignment automatically records a system audit event",
      "Track per-feature latency and fallback rate across the AI Orchestrator",
      "Manage account status and curate the blind AI evaluation video set",
    ],
    ctaTo: "/login",
    ctaVi: "Trải nghiệm với tài khoản Quản trị",
    ctaEn: "Try with Admin Demo Account",
  },
};

export function GymFlowSystemShowcase() {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [activeRole, setActiveRole] = useState<ShowcaseRole>("MEMBER");
  const current = ROLE_SPOTLIGHTS[activeRole];

  return (
    <div className="gf-workspace">
      <SectionCard
        title={isEn ? "Three Specialized Workspaces, One Unified System" : "Ba không gian chuyên biệt trong một hệ thống đồng nhất"}
        subtitle={
          isEn
            ? "Switch roles below to inspect the live biomechanics thresholds, coaching workflows, and AI governance tools built into GymAI."
            : "Chọn từng vai trò bên dưới để xem chuẩn góc khớp sinh cơ học, quy trình huấn luyện và công cụ quản trị AI thực tế của GymAI."
        }
        actions={
          <StatusBadge tone="accent" dot={false}>
            {isEn ? current.badgeEn : current.badgeVi}
          </StatusBadge>
        }
      >
        <SegmentedTabs
          active={activeRole}
          onChange={setActiveRole}
          tabs={[
            { key: "MEMBER", label: isEn ? ROLE_SPOTLIGHTS.MEMBER.tabEn : ROLE_SPOTLIGHTS.MEMBER.tabVi },
            { key: "TRAINER", label: isEn ? ROLE_SPOTLIGHTS.TRAINER.tabEn : ROLE_SPOTLIGHTS.TRAINER.tabVi },
            { key: "ADMIN", label: isEn ? ROLE_SPOTLIGHTS.ADMIN.tabEn : ROLE_SPOTLIGHTS.ADMIN.tabVi },
          ]}
        />

        <p className="gf-callout" style={{ margin: 0 }}>
          {isEn ? current.summaryEn : current.summaryVi}
        </p>

        <div className="gf-bento-grid">
          {current.metrics.map((m) => (
            <StatTile
              key={m.labelEn}
              label={isEn ? m.labelEn : m.labelVi}
              value={m.value}
              hint={isEn ? m.hintEn : m.hintVi}
              tone={m.tone}
            />
          ))}
        </div>

        <div className="gf-showcase-footer">
          <ul className="gf-showcase-list">
            {(isEn ? current.highlightsEn : current.highlightsVi).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <Link to={current.ctaTo} className="gf-btn gf-btn--primary">
            {isEn ? current.ctaEn : current.ctaVi}
          </Link>
        </div>
      </SectionCard>
    </div>
  );
}
