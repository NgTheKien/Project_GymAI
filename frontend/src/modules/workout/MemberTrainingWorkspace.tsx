import { useCallback, useEffect, useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { SegmentedTabs } from "../../shared/ui/GymFlowPrimitives";
import { WorkoutTemplateAndTimerCard } from "../template/WorkoutTemplateAndTimerCard";
import type { WorkoutTemplateItem } from "../template/workoutTemplateApi";
import { MemberCoachingNotesCard } from "../coaching/MemberCoachingNotesCard";
import { coachingNoteApi } from "../coaching/coachingNoteApi";
import { MemberQuickSummaryBar } from "./MemberQuickSummaryBar";

type TrainingTab = "TEMPLATES" | "NOTES" | "METRICS";

export function MemberTrainingWorkspace({
  onApplyTemplate,
}: {
  onApplyTemplate?: (template: WorkoutTemplateItem) => void;
}) {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [tab, setTab] = useState<TrainingTab>("TEMPLATES");
  const [unreadNotes, setUnreadNotes] = useState(0);

  const refreshUnread = useCallback(async () => {
    const res = await coachingNoteApi.listMine();
    setUnreadNotes(res?.summary.unacknowledged ?? 0);
  }, []);

  useEffect(() => {
    void refreshUnread();
  }, [refreshUnread]);

  return (
    <div className="gf-workspace">
      <SegmentedTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: "TEMPLATES", label: isEn ? "Templates & Rest Timer" : "Giáo án mẫu & Đồng hồ nghỉ" },
          {
            key: "NOTES",
            label: isEn ? "Coach Feedback" : "Ghi chú HLV",
            badge: unreadNotes,
          },
          { key: "METRICS", label: isEn ? "1RM & Weekly Target" : "1RM & Nhịp tuần" },
        ]}
      />

      {tab === "TEMPLATES" && <WorkoutTemplateAndTimerCard onApplyTemplate={onApplyTemplate} />}
      {tab === "NOTES" && <MemberCoachingNotesCard onChanged={() => void refreshUnread()} />}
      {tab === "METRICS" && <MemberQuickSummaryBar />}
    </div>
  );
}
