//frontend-web\src\features\dashboard\components\Dashboard.tsx
import Spinner from "../../../shared/components/Spinner";
import StatCard from "../../../shared/components/StatCard";
import ErrorAlert from "../../../shared/components/ErrorAlert";

interface DashboardProps {
  incomeLabel: string;
  expenseLabel: string;
  savingLabel: string;
  balanceLabel: string;
  netWorthLabel: string;
  hasData: boolean;
  loading: boolean;
  error: string;
}

export default function Dashboard({
  incomeLabel, expenseLabel, savingLabel, balanceLabel, netWorthLabel, hasData, loading, error,
}: DashboardProps) {
  // Keep the last totals on screen while another month loads, so the cards don't flicker.
  if (loading && !hasData) return <Spinner className="d-flex justify-content-center py-4" />;
  if (error) return <ErrorAlert message={error} />;
  if (!hasData) return null;

  return (
    <div className="row g-3">
      <div className="col-sm-6 col-xl">
        <StatCard title="Total Income" value={incomeLabel} variant="success" />
      </div>
      <div className="col-sm-6 col-xl">
        <StatCard title="Total Expenses" value={expenseLabel} variant="danger" />
      </div>
      <div className="col-sm-6 col-xl">
        <StatCard title="Saved" value={savingLabel} variant="info" />
      </div>
      <div className="col-sm-6 col-xl">
        <StatCard title="Balance" value={balanceLabel} variant="primary" />
      </div>
      <div className="col-sm-6 col-xl">
        <StatCard title="Net worth" value={netWorthLabel} variant="dark" hint="All time, with your accounts" />
      </div>
    </div>
  );
}
