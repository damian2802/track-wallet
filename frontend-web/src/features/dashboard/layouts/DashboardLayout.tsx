// frontend-web\src\features\dashboard\layouts\DashboardLayout.tsx
import { useSession } from "../../../lib/auth-client";
import AccountSummaryList from "../components/AccountSummaryList";
import Dashboard from "../components/Dashboard";
import DashboardSection from "../components/DashboardSection";
import ErrorAlert from "../../../shared/components/ErrorAlert";
import MonthFilter from "../../../shared/components/MonthFilter";
import Spinner from "../../../shared/components/Spinner";
import StatCards from "../../../shared/components/StatCards";
import { useDashboard } from "../hooks/useDashboard";
import { useDashboardAccounts } from "../hooks/useDashboardAccounts";
import { useDashboardFuel } from "../hooks/useDashboardFuel";
import { useDashboardUpcoming } from "../hooks/useDashboardUpcoming";
import { useDashboardCategories } from "../hooks/useDashboardCategories";
import CategoryDonut from "../components/CategoryDonut";
import SegmentedToggle from "../../../shared/components/SegmentedToggle";
import CategoryBreakdownList from "../components/CategoryBreakdownList";
import UpcomingList from "../components/UpcomingList";

export default function DashboardLayout() {
  const { data: session } = useSession();
  const dashboard = useDashboard();
  const accounts = useDashboardAccounts();
  const fuel = useDashboardFuel(dashboard.selectedMonth);
  const upcoming = useDashboardUpcoming();
  const byCategory = useDashboardCategories(dashboard.selectedMonth);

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
        netWorthLabel={dashboard.netWorthLabel}
        hasData={dashboard.hasData}
        loading={dashboard.loading}
        error={dashboard.error}
      />

      <div className="mt-5">
        <DashboardSection title="By category" note={dashboard.monthLabel} linkTo="/categories" linkLabel="Categories">
          <div className="mb-3">
            <SegmentedToggle
              options={byCategory.typeOptions}
              value={byCategory.type}
              ariaLabel="Show expenses or income"
              onChange={byCategory.setType}
            />
          </div>
          <ErrorAlert message={byCategory.error} />
          {byCategory.isLoading && !byCategory.hasData && <Spinner className="d-flex justify-content-center py-4" />}
          {byCategory.isEmpty && <p className="text-muted mb-0">{byCategory.emptyLabel}</p>}
          {byCategory.rows.length > 0 && (
            <div className="row g-4 align-items-center">
              <div className="col-md-5">
                <CategoryDonut
                  slices={byCategory.slices}
                  centerValue={byCategory.centerValue}
                  centerLabel={byCategory.centerLabel}
                  ariaLabel={byCategory.chartLabel}
                  onActiveChange={byCategory.setActiveId}
                />
              </div>
              <div className="col-md-7">
                <CategoryBreakdownList rows={byCategory.rows} onActiveChange={byCategory.setActiveId} />
                {byCategory.otherNote && <div className="small text-muted mt-2">{byCategory.otherNote}</div>}
              </div>
            </div>
          )}
        </DashboardSection>
      </div>

      <ErrorAlert message={upcoming.error} className="mt-4" />
      {upcoming.hasRecurring && (
        <div className="mt-5">
          <DashboardSection title="Upcoming" note={upcoming.note} linkTo="/recurring" linkLabel="All recurring">
            <div className="mb-3">
              <StatCards items={upcoming.totalItems} />
            </div>
            <UpcomingList items={upcoming.items} emptyLabel={upcoming.emptyLabel} />
          </DashboardSection>
        </div>
      )}

      <ErrorAlert message={accounts.error} className="mt-4" />
      {accounts.hasAccounts && (
        <div className="mt-5">
          <DashboardSection title="Accounts" note="Values are always up to today" linkTo="/accounts" linkLabel="All accounts">
            <div className="mb-3">
              <StatCards items={accounts.totalItems} />
            </div>
            <AccountSummaryList items={accounts.items} />
          </DashboardSection>
        </div>
      )}

      <ErrorAlert message={fuel.error} className="mt-4" />
      {fuel.hasVehicles && (
        <div className="mt-5">
          <DashboardSection title="Vehicles" note={`All cars · ${dashboard.monthLabel}`} linkTo="/vehicles" linkLabel="Per car">
            {fuel.isLoading && fuel.items.length === 0 ? (
              <Spinner className="d-flex justify-content-center py-4" />
            ) : (
              <StatCards items={fuel.items} />
            )}
          </DashboardSection>
        </div>
      )}

      <div className="mt-5 alert alert-info">
        Logged in as <strong>{session?.user?.email}</strong>
      </div>
    </div>
  );
}
