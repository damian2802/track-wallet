import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../shared/widget/error_retry.dart';
import '../../../shared/widget/loading_indicator.dart';
import '../../authentication/provider/auth_provider.dart';
import '../provider/dashboard_provider.dart';
import '../widget/dashboard_summary.dart';
import '../../../shared/widget/month_filter.dart';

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
    );
  }
}
