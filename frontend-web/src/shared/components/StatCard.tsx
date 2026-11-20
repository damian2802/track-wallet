export type StatVariant = "primary" | "success" | "danger" | "info" | "dark";

interface StatCardProps {
  title: string;
  value: string;
  variant: StatVariant;
  /** Small muted line under the value. */
  hint?: string;
}

export default function StatCard({ title, value, variant, hint }: StatCardProps) {
  return (
    <div className={`card border-${variant} h-100`}>
      <div className="card-body">
        <h6 className={`card-subtitle mb-1 text-${variant}`}>{title}</h6>
        <h3 className="card-title mb-0">{value}</h3>
        {hint && <div className="small text-muted mt-1">{hint}</div>}
      </div>
    </div>
  );
}
