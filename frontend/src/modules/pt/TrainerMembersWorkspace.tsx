import { useState } from "react";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { SegmentedTabs } from "../../shared/ui/GymFlowPrimitives";
import { TrainerMemberRadarCard } from "../readiness/TrainerMemberRadarCard";
import { TrainerCoachingNotesCard } from "../coaching/TrainerCoachingNotesCard";
import { TrainerWorkspaceEnhancer } from "./TrainerWorkspaceEnhancer";

type TrainerTab = "RADAR" | "NOTES" | "TOOLS";

export function TrainerMembersWorkspace() {
  const { locale } = useLocale();
  const isEn = locale === "en";
  const [tab, setTab] = useState<TrainerTab>("RADAR");
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null);

  const handleSelectMemberFromRadar = (memberId: number) => {
    setSelectedMemberId(memberId);
    setTab("NOTES");
  };

  return (
    <div className="gf-workspace">
      <SegmentedTabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: "RADAR", label: isEn ? "Recovery Radar" : "Radar phục hồi" },
          { key: "NOTES", label: isEn ? "Technical Notes" : "Gửi & theo dõi ghi chú" },
          { key: "TOOLS", label: isEn ? "Load & RPE Tool" : "Công cụ tải hiệp & RPE" },
        ]}
      />

      {tab === "RADAR" && (
        <TrainerMemberRadarCard onSelectMember={handleSelectMemberFromRadar} />
      )}
      {tab === "NOTES" && (
        <TrainerCoachingNotesCard preselectedMemberId={selectedMemberId} />
      )}
      {tab === "TOOLS" && <TrainerWorkspaceEnhancer />}
    </div>
  );
}
