import { ModernChartSurface, type ModernChartOption } from "@/components/charts/modern-chart-surface";
import { SectionCard } from "@/components/page/shared/section-card";

type EntityGoogleTrendCardProps = {
  option: ModernChartOption | null;
  emptyMessage: string;
};

export function EntityGoogleTrendCard({
  option,
  emptyMessage,
}: EntityGoogleTrendCardProps) {
  return (
    <SectionCard>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5f99a0]">
        Trends
      </p>
      <h3 className="mt-2 text-base font-semibold text-slate-900">Google Search</h3>
      <div className="mt-4">
        <ModernChartSurface option={option} height={320} emptyMessage={emptyMessage} />
      </div>
    </SectionCard>
  );
}
