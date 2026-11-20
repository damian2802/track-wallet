import StatCard, { type StatVariant } from "./StatCard";

// One stat card's content, ready to render.
export interface StatItem {
  title: string;
  value: string;
  hint: string;
  variant: StatVariant;
}

interface StatCardsProps {
  items: StatItem[];
}

// A responsive grid of stat cards.
export default function StatCards({ items }: StatCardsProps) {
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
