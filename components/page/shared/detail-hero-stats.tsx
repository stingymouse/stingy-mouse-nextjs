type DetailHeroStat = {
  label: string;
  value: string;
};

type DetailHeroStatsProps = {
  stats: DetailHeroStat[];
};

export function DetailHeroStats({ stats }: DetailHeroStatsProps) {
  if (!stats.length) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm leading-6 text-slate-600">
      {stats.map((stat) => (
        <span key={stat.label}>
          {stat.value} {stat.label}
        </span>
      ))}
    </div>
  );
}
