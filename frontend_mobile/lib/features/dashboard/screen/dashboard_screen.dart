import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../core/theme/app_theme.dart';
import '../../authentication/provider/auth_provider.dart';
import '../provider/dashboard_provider.dart';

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
        onRefresh: () => context.read<DashboardProvider>().loadDashboardData(),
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
            _MonthFilter(selectedMonth: dashboard.selectedMonth),
            const SizedBox(height: 16),
            _SummarySection(dashboard: dashboard),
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
}

class _MonthFilter extends StatelessWidget {
  const _MonthFilter({required this.selectedMonth});

  final DateTime? selectedMonth;

  @override
  Widget build(BuildContext context) {
    final provider = context.read<DashboardProvider>();

    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        child: Row(
          children: [
            IconButton(
              icon: const Icon(Icons.chevron_left),
              onPressed: provider.canGoToPreviousMonth ? provider.handlePreviousMonth : null,
            ),
            Expanded(
              child: Center(
                child: Text(
                  provider.monthLabel,
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
            ),
            IconButton(
              icon: const Icon(Icons.chevron_right),
              onPressed: provider.canGoToNextMonth ? provider.handleNextMonth : null,
            ),
            TextButton(
              onPressed: provider.handleToggleAllTime,
              child: Text(provider.toggleLabel),
            ),
          ],
        ),
      ),
    );
  }
}

class _SummarySection extends StatelessWidget {
  const _SummarySection({required this.dashboard});

  final DashboardProvider dashboard;

  @override
  Widget build(BuildContext context) {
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
                onPressed: () =>
                    context.read<DashboardProvider>().loadDashboardData(),
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
      );
    }

    final colors = Theme.of(context).extension<AppColors>()!;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            _SummaryRow(
              label: 'Income',
              amountLabel: dashboard.incomeLabel,
              icon: Icons.arrow_downward,
              color: colors.income,
            ),
            const SizedBox(height: 16),
            _SummaryRow(
              label: 'Expense',
              amountLabel: dashboard.expenseLabel,
              icon: Icons.arrow_upward,
              color: colors.expense,
            ),
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 16),
              child: Divider(height: 1),
            ),
            _SummaryRow(
              label: 'Balance',
              amountLabel: dashboard.balanceLabel,
              icon: Icons.account_balance_wallet,
              color: Theme.of(context).colorScheme.primary,
              emphasize: true,
            ),
          ],
        ),
      ),
    );
  }
}

class _SummaryRow extends StatelessWidget {
  const _SummaryRow({
    required this.label,
    required this.amountLabel,
    required this.icon,
    required this.color,
    this.emphasize = false,
  });

  final String label;
  final String amountLabel;
  final IconData icon;
  final Color color;
  final bool emphasize;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final labelStyle = emphasize
        ? textTheme.titleMedium?.copyWith(fontWeight: FontWeight.bold)
        : textTheme.bodyLarge;
    final amountStyle = emphasize
        ? textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold)
        : textTheme.titleMedium;

    return Row(
      children: [
        Icon(icon, color: color, size: 20),
        const SizedBox(width: 12),
        Expanded(child: Text(label, style: labelStyle)),
        Text(amountLabel, style: amountStyle),
      ],
    );
  }
}