import { useCallback, useEffect, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import {
  SegmentedTabs,
  StatTile,
  type SemanticTone,
} from "../../shared/ui/GymFlowPrimitives";
import { BodyMetricsTrackerCard } from "./BodyMetricsTrackerCard";
import {
  bodyMeasurementApi,
  type BodyMeasurementHistoryResponse,
} from "./bodyMeasurementApi";
import { DailyReadinessCard } from "../readiness/DailyReadinessCard";
import {
  readinessApi,
  type ReadinessHistoryResponse,
} from "../readiness/readinessApi";

type ProgressTab = "BODY" | "READINESS";

export function MemberProgressWorkspace() {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [tab, setTab] = useState<ProgressTab>("BODY");
  const [bodyData, setBodyData] = useState<BodyMeasurementHistoryResponse | null>(null);
  const [readinessData, setReadinessData] = useState<ReadinessHistoryResponse | null>(null);

  const refreshSummary = useCallback(async () => {
    const [b, r] = await Promise.all([
      bodyMeasurementApi.getHistory(),
      readinessApi.getMyHistory(),
    ]);
    setBodyData(b);
    setReadinessData(r);
  }, []);

  useEffect(() => {
    void refreshSummary();
  }, [refreshSummary]);

  const bSum = bodyData?.summary;
  const rSum = readinessData?.summary;
  const readinessTone: SemanticTone =
    rSum?.latestStatusCode === "READY"
      ? "ok"
      : rSum?.latestStatusCode === "MODERATE"
        ? "warn"
        : rSum?.latestStatusCode === "DELOAD"
          ? "danger"
          : "neutral";

  return (
    <div className="gf-workspace">
      <div className="gf-fernly-strip">
        <StatTile
          label={isEn ? "Current Weight" : "Cân nặng hiện tại"}
          value={bSum?.latestWeightKg != null ? `${bSum.latestWeightKg} kg` : "—"}
          hint={
            bSum?.weightDeltaKg != null
              ? `${bSum.weightDeltaKg > 0 ? `+${bSum.weightDeltaKg}` : bSum.weightDeltaKg} kg`
              : undefined
          }
        />
        <StatTile
          label={isEn ? "Asian BMI" : "BMI chuẩn Châu Á"}
          value={bSum?.latestBmi != null ? bSum.latestBmi : "—"}
          hint={bSum?.latestCategoryVi ? (isEn ? bSum.latestCategoryEn : bSum.latestCategoryVi) : undefined}
          tone="accent"
        />
        <StatTile
          label={isEn ? "Today's Readiness" : "Điểm Sẵn sàng"}
          value={rSum?.latestScore != null ? `${rSum.latestScore}/100` : "—"}
          tone={readinessTone}
        />
        <StatTile
          label={isEn ? "7-Day Readiness Avg" : "Trung bình 7 ngày"}
          value={rSum?.avg7DayScore != null ? rSum.avg7DayScore : "—"}
          hint={rSum?.totalCheckIns ? `${rSum.totalCheckIns} ${isEn ? "days" : "ngày"}` : undefined}
        />
      </div>

      <SegmentedTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: "BODY", label: isEn ? "Body Metrics & Trend" : "Chỉ số cơ thể & Xu hướng" },
          { key: "READINESS", label: isEn ? "Readiness & Recovery" : "Sẵn sàng & Phục hồi" },
        ]}
      />

      {tab === "BODY" ? (
        <BodyMetricsTrackerCard onChanged={() => void refreshSummary()} />
      ) : (
        <DailyReadinessCard onChanged={() => void refreshSummary()} />
      )}
    </div>
  );
}
