//frontend-web\src\features\dashboard\components\Dashboard.tsx
import Spinner from "../../../shared/components/Spinner";
import StatCard from "../../../shared/components/StatCard";
import ErrorAlert from "../../../shared/components/ErrorAlert";

interface DashboardProps {
  incomeLabel: string;
  expenseLabel: string;
  balanceLabel: string;
  hasData: boolean;
  loading: boolean;
  error: string;
}

export default function Dashboard({
  incomeLabel, expenseLabel, balanceLabel, hasData, loading, error,
}: DashboardProps) {
  if (loading) return <Spinner className="d-flex justify-content-center py-4" />;
  if (error) return <ErrorAlert message={error} />;
  if (!hasData) return null;

  return (
    <div className="row g-3">
      <div className="col-md-4">
        <StatCard title="Total Income" value={incomeLabel} variant="success" />
      </div>
      <div className="col-md-4">
        <StatCard title="Total Expenses" value={expenseLabel} variant="danger" />
      </div>
      <div className="col-md-4">
        <StatCard title="Balance" value={balanceLabel} variant="primary" />
      </div>
    </div>
  );
}
