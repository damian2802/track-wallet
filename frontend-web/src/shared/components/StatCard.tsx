interface StatCardProps {
  title: string;
  value: string;
  variant: "primary" | "success" | "danger" | "info";
}

export default function StatCard({ title, value, variant }: StatCardProps) {
  return (
    <div className={`card border-${variant}`}>
      <div className="card-body">
        <h6 className={`card-subtitle mb-1 text-${variant}`}>{title}</h6>
        <h3 className="card-title mb-0">{value}</h3>
      </div>
    </div>
  );
}
