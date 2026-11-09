import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../authentication/provider/auth_provider.dart';
import '../provider/dashboard_provider.dart';
import '../widget/dashboard_summary.dart';
import '../widget/month_filter.dart';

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
          ],
        ),
      ),
    );
  }

  Widget _summary(BuildContext context, DashboardProvider dashboard) {
    if (dashboard.isLoading && dashboard.data == null) {
      return const Center(
        child: Padding(
          padding: EdgeInsets.symmetric(vertical: 32),
          child: CircularProgressIndicator(),
        ),
      );
    }

    if (dashboard.hasError) {
      return Card(
        color: Theme.of(context).colorScheme.errorContainer,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              const Icon(Icons.error_outline),
              const SizedBox(width: 12),
              Expanded(
                child: Text(dashboard.errorMessage ?? 'Failed to load data'),
              ),
              TextButton(
                onPressed: dashboard.loadDashboardData,
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
      );
    }

    return DashboardSummary(
      incomeLabel: dashboard.incomeLabel,
      expenseLabel: dashboard.expenseLabel,
      balanceLabel: dashboard.balanceLabel,
    );
  }
}
