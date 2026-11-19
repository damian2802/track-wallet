// frontend-web\src\features\dashboard\layouts\DashboardLayout.tsx
import { useSession } from "../../../lib/auth-client";
import Dashboard from "../components/Dashboard";
import MonthFilter from "../../../shared/components/MonthFilter";
import { useDashboard } from "../hooks/useDashboard";

export default function DashboardLayout() {
  const { data: session } = useSession();
  const dashboard = useDashboard();

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-4">
        <h4 className="mb-0">Dashboard</h4>
        <MonthFilter
          monthLabel={dashboard.monthLabel}
          toggleLabel={dashboard.toggleLabel}
          canGoToPrevious={dashboard.canGoToPreviousMonth}
          canGoToNext={dashboard.canGoToNextMonth}
          disabled={dashboard.loading}
          onPrevious={dashboard.handlePreviousMonth}
          onNext={dashboard.handleNextMonth}
          onToggle={dashboard.handleToggleAllTime}
        />
      </div>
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
