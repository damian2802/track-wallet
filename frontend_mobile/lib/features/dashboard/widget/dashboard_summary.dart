import 'package:flutter/material.dart';

import '../../../core/theme/app_theme.dart';

/// Income / expense / saved / balance card. Amounts come in already formatted.
class DashboardSummary extends StatelessWidget {
  const DashboardSummary({
    super.key,
    required this.incomeLabel,
    required this.expenseLabel,
    required this.savingLabel,
    required this.balanceLabel,
    required this.netWorthLabel,
  });

  final String incomeLabel;
  final String expenseLabel;
  final String savingLabel;
  final String balanceLabel;

  /// Always all time, even when a month is picked.
  final String netWorthLabel;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).extension<AppColors>()!;

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            _SummaryRow(
              label: 'Income',
              amountLabel: incomeLabel,
              icon: Icons.arrow_downward,
              color: colors.income,
            ),
            const SizedBox(height: 16),
            _SummaryRow(
              label: 'Expense',
              amountLabel: expenseLabel,
              icon: Icons.arrow_upward,
              color: colors.expense,
            ),
            const SizedBox(height: 16),
            _SummaryRow(
              label: 'Saved',
              amountLabel: savingLabel,
              icon: Icons.savings,
              color: colors.saving,
            ),
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 16),
              child: Divider(height: 1),
            ),
            _SummaryRow(
              label: 'Balance',
              amountLabel: balanceLabel,
              icon: Icons.account_balance_wallet,
              color: Theme.of(context).colorScheme.primary,
              emphasize: true,
            ),
            const SizedBox(height: 16),
            _SummaryRow(
              label: 'Net worth (all time)',
              amountLabel: netWorthLabel,
              icon: Icons.trending_up,
              color: Theme.of(context).colorScheme.secondary,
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
