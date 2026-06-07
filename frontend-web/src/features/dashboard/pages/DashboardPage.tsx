import { useSession } from "../../../lib/auth-client";

export default function DashboardPage() {
  const { data: session } = useSession();

  return (
    <div>
      <h4 className="mb-4">Dashboard</h4>
      <div className="row g-3">
        <div className="col-md-4">
          <div className="card border-success">
            <div className="card-body">
              <h6 className="card-subtitle mb-1 text-success">Total Income</h6>
              <h3 className="card-title mb-0">RM 0.00</h3>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-danger">
            <div className="card-body">
              <h6 className="card-subtitle mb-1 text-danger">Total Expenses</h6>
              <h3 className="card-title mb-0">RM 0.00</h3>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-primary">
            <div className="card-body">
              <h6 className="card-subtitle mb-1 text-primary">Balance</h6>
              <h3 className="card-title mb-0">RM 0.00</h3>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 alert alert-info">
        Logged in as <strong>{session?.user?.email}</strong>
      </div>
    </div>
  );
}
