import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../shared/widget/error_retry.dart';
import '../../../shared/widget/loading_indicator.dart';
import '../../authentication/provider/auth_provider.dart';
import '../provider/dashboard_provider.dart';
import '../widget/account_summary_list.dart';
import '../widget/dashboard_section.dart';
import '../widget/dashboard_summary.dart';
import '../widget/upcoming_list.dart';
import '../../../shared/widget/month_filter.dart';
import '../../../shared/widget/stat_grid.dart';

class DashboardScreen extends StatelessWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final dashboard = context.watch<DashboardProvider>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('TrackWallet'),
        actions: [
          IconButton(
            tooltip: 'Log out',
            icon: const Icon(Icons.logout),
            onPressed: () async {
              await context.read<AuthProvider>().logout();
              if (!context.mounted) return;
              Navigator.pushNamedAndRemoveUntil(
                context,
                '/login',
                (route) => false,
              );
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: dashboard.loadDashboardData,
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            Text(
              'Welcome, ${auth.userName ?? 'User'}!',
              style: Theme.of(context).textTheme.headlineMedium,
            ),
            const SizedBox(height: 8),
            Text(
              auth.userEmail ?? '',
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            const SizedBox(height: 24),
            MonthFilter(
              monthLabel: dashboard.monthLabel,
              toggleLabel: dashboard.toggleLabel,
              onPrevious: dashboard.canGoToPreviousMonth ? dashboard.handlePreviousMonth : null,
              onNext: dashboard.canGoToNextMonth ? dashboard.handleNextMonth : null,
              onToggle: dashboard.handleToggleAllTime,
            ),
            const SizedBox(height: 16),
            _summary(context, dashboard),
            if (dashboard.sectionsError != null) ...[
              const SizedBox(height: 16),
              Text(dashboard.sectionsError!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
            ],
            if (dashboard.upcomingError != null) ...[
              const SizedBox(height: 16),
              Text(dashboard.upcomingError!, style: TextStyle(color: Theme.of(context).colorScheme.error)),
            ],
            if (dashboard.hasUpcoming) ...[
              const SizedBox(height: 32),
              DashboardSection(
                title: 'Upcoming',
                note: dashboard.upcomingNote,
                actionLabel: 'All recurring',
                onAction: () => Navigator.pushNamed(context, '/recurring'),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    StatGrid(items: dashboard.upcomingTotalItems),
                    const SizedBox(height: 8),
                    UpcomingList(rows: dashboard.upcomingRows, emptyLabel: dashboard.upcomingEmptyLabel),
                  ],
                ),
              ),
            ],
            if (dashboard.hasAccounts) ...[
              const SizedBox(height: 32),
              DashboardSection(
                title: 'Accounts',
                note: 'Values are always up to today',
                actionLabel: 'All accounts',
                onAction: () => Navigator.pushNamed(context, '/accounts'),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    StatGrid(items: dashboard.accountTotalItems),
                    const SizedBox(height: 8),
                    AccountSummaryList(rows: dashboard.accountRows),
                  ],
                ),
              ),
            ],
            if (dashboard.hasVehicles) ...[
              const SizedBox(height: 32),
              DashboardSection(
                title: 'Vehicles',
                note: dashboard.fuelNote,
                actionLabel: 'Per car',
                onAction: () => Navigator.pushNamed(context, '/vehicles'),
                child: StatGrid(items: dashboard.fuelItems),
              ),
            ],
            const SizedBox(height: 32),
            Card(
              child: ListTile(
                leading: const Icon(Icons.receipt_long),
                title: const Text('Transactions'),
                subtitle: const Text('View your income and expenses'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.pushNamed(context, '/transactions'),
              ),
            ),
            Card(
              child: ListTile(
                leading: const Icon(Icons.event_repeat),
                title: const Text('Recurring'),
                subtitle: const Text('Bills, subscriptions and salary added automatically'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.pushNamed(context, '/recurring'),
              ),
            ),
            Card(
              child: ListTile(
                leading: const Icon(Icons.category),
                title: const Text('Categories'),
                subtitle: const Text('Add, rename and delete your categories'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.pushNamed(context, '/categories'),
              ),
            ),
            Card(
              child: ListTile(
                leading: const Icon(Icons.local_gas_station),
                title: const Text('Vehicles'),
                subtitle: const Text('Your cars, fuel economy and cost per km'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.pushNamed(context, '/vehicles'),
              ),
            ),
            Card(
              child: ListTile(
                leading: const Icon(Icons.savings),
                title: const Text('Accounts'),
                subtitle: const Text('ASNB, Moomoo, BSN: what you put in and what it is worth'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.pushNamed(context, '/accounts'),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _summary(BuildContext context, DashboardProvider dashboard) {
    if (dashboard.isLoading && dashboard.data == null) {
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 32),
        child: LoadingIndicator(),
      );
    }

    if (dashboard.hasError) {
      return Card(
        color: Theme.of(context).colorScheme.errorContainer,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: ErrorRetry(
            message: dashboard.errorMessage ?? 'Failed to load data',
            onRetry: dashboard.loadDashboardData,
            retryLabel: 'Retry',
          ),
        ),
      );
    }

    return DashboardSummary(
      incomeLabel: dashboard.incomeLabel,
      expenseLabel: dashboard.expenseLabel,
      savingLabel: dashboard.savingLabel,
      balanceLabel: dashboard.balanceLabel,
      netWorthLabel: dashboard.netWorthLabel,
    );
  }
}
