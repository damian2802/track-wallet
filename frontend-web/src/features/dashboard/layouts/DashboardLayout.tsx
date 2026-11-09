// frontend-web\src\features\dashboard\layouts\DashboardLayout.tsx
import { useSession } from "../../../lib/auth-client";
import Dashboard from "../components/Dashboard";
import { useDashboard } from "../hooks/useDashboard";

export default function DashboardLayout() {
  const { data: session } = useSession();
  const dashboard = useDashboard();

  return (
    <div>
      <h4 className="mb-4">Dashboard</h4>
      <Dashboard
        incomeLabel={dashboard.incomeLabel}
        expenseLabel={dashboard.expenseLabel}
        savingLabel={dashboard.savingLabel}
        balanceLabel={dashboard.balanceLabel}
        hasData={dashboard.hasData}
        loading={dashboard.loading}
        error={dashboard.error}
      />
      <div className="mt-4 alert alert-info">
        Logged in as <strong>{session?.user?.email}</strong>
      </div>
    </div>
  );
}
