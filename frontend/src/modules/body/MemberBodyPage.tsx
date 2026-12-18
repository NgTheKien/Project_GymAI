import { AppShell } from "../../shared/components/AppShell";
import { useLocale } from "../../shared/i18n/LocaleContext";
import { MemberProgressWorkspace } from "./MemberProgressWorkspace";

export function MemberBodyPage() {
  const { locale } = useLocale();
  const isEn = locale === "en";

  return (
    <AppShell
      role="MEMBER"
      title={isEn ? "Body Metrics & Recovery" : "Chỉ số cơ thể & Phục hồi"}
      subtitle={
        isEn
          ? "Track Asian BMI (WHO WPRO), Deurenberg body fat, MET session calories, and daily readiness."
          : "Theo dõi BMI chuẩn châu Á (WHO WPRO), mỡ cơ thể Deurenberg, calo MET và điểm sẵn sàng hằng ngày."
      }
    >
      <MemberProgressWorkspace />
    </AppShell>
  );
}
