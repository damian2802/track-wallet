import type { StatItem } from "../utils/vehicleView";
import StatCard from "../../../shared/components/StatCard";

interface FuelStatsCardsProps {
  items: StatItem[];
}

export default function FuelStatsCards({ items }: FuelStatsCardsProps) {
  return (
    <div className="row g-3">
      {items.map((item) => (
        <div key={item.title} className="col-sm-6 col-xl-4">
          <StatCard title={item.title} value={item.value} variant={item.variant} hint={item.hint} />
        </div>
      ))}
    </div>
  );
}
