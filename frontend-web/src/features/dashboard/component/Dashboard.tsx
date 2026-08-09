//frontend-web\src\features\dashboard\component\Dashboard.tsx
import { GetDashboardDataResponse } from "@project/shared-types";

export default function Dashboard({ data, loading, error }: {
  data: GetDashboardDataResponse | null, loading: boolean;
  error: Error | null;
}) {

  if (loading) return <div>Loading...</div>;
  if (error) return <div className="alert alert-danger">Error: {error.message}</div>;
  if (!data) return null;

  return (

    <div className="row g-3">
      <div className="col-md-4">
        <div className="card border-success">
          <div className="card-body">
            <h6 className="card-subtitle mb-1 text-success">Total Income</h6>
            <h3 className="card-title mb-0">RM {data?.total_income}</h3>
          </div>
        </div>
      </div>
      <div className="col-md-4">
        <div className="card border-danger">
          <div className="card-body">
            <h6 className="card-subtitle mb-1 text-danger">Total Expenses</h6>
            <h3 className="card-title mb-0">RM {data?.total_expense}</h3>
          </div>
        </div>
      </div>
      <div className="col-md-4">
        <div className="card border-primary">
          <div className="card-body">
            <h6 className="card-subtitle mb-1 text-primary">Balance</h6>
            <h3 className="card-title mb-0">RM {data?.total_balance}</h3>
          </div>
        </div>
      </div>
    </div>
  );
}