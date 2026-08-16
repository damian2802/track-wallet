import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../authentication/provider/auth_provider.dart';
import '../provider/dashboard_provider.dart';

class DashboardScreen extends StatelessWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (_) => DashboardProvider()..loadDashboardData(),
      child: const _DashboardView(),
    );
  }
}

class _DashboardView extends StatelessWidget {
  const _DashboardView();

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
    final isAllTime = selectedMonth == null;
    final now = DateTime.now();
    final atCurrentMonth = !isAllTime &&
        selectedMonth!.year == now.year &&
        selectedMonth!.month == now.month;

    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        child: Row(
          children: [
            IconButton(
              icon: const Icon(Icons.chevron_left),
              onPressed: isAllTime
                  ? null
                  : () => provider.selectMonth(
                        DateTime(selectedMonth!.year, selectedMonth!.month - 1),
                      ),
            ),
            Expanded(
              child: Center(
                child: Text(
                  isAllTime ? 'All time' : _formatMonth(selectedMonth!),
                  style: Theme.of(context).textTheme.titleMedium,
                ),
              ),
            ),
            IconButton(
              icon: const Icon(Icons.chevron_right),
              onPressed: (isAllTime || atCurrentMonth)
                  ? null
                  : () => provider.selectMonth(
                        DateTime(selectedMonth!.year, selectedMonth!.month + 1),
                      ),
            ),
            TextButton(
              onPressed: () => provider.selectMonth(
                isAllTime ? DateTime(now.year, now.month) : null,
              ),
              child: Text(isAllTime ? 'This month' : 'All time'),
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

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            _SummaryRow(
              label: 'Income',
              amount: dashboard.totalIncome,
              icon: Icons.arrow_downward,
              color: Colors.green,
            ),
            const SizedBox(height: 16),
            _SummaryRow(
              label: 'Expense',
              amount: dashboard.totalExpense,
              icon: Icons.arrow_upward,
              color: Colors.red,
            ),
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 16),
              child: Divider(height: 1),
            ),
            _SummaryRow(
              label: 'Balance',
              amount: dashboard.totalBalance,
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
    required this.amount,
    required this.icon,
    required this.color,
    this.emphasize = false,
  });

  final String label;
  final double amount;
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
        Text(_formatCurrency(amount), style: amountStyle),
      ],
    );
  }
}

String _formatCurrency(double amount) => 'RM ${amount.toStringAsFixed(2)}';

String _formatMonth(DateTime date) {
  const names = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return '${names[date.month - 1]} ${date.year}';
}