// frontend-web\src\features\dashboard\pages\DashboardPage.tsx
import { useSession } from "../../../lib/auth-client";
import Dashboard from "../component/Dashboard";
import { useDashboard } from "../hooks/useDashboard";



export default function DashboardPage() {
  const { data: session } = useSession();
  const dashboardHook = useDashboard();
  return (
    <div>
      <h4 className="mb-4">Dashboard</h4>
      <Dashboard
        data={dashboardHook.data}
        loading={dashboardHook.loading}
        error={dashboardHook.error}
      />
      <div className="mt-4 alert alert-info">
        Logged in as <strong>{session?.user?.email}</strong>
      </div>
    </div>
  );
}
