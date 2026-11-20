import 'package:flutter/material.dart';

import '../../../core/theme/app_theme.dart';

/// A deposit into or withdrawal from an account. Read-only: these are edited
/// on the Transactions screen.
class AccountTransactionTile extends StatelessWidget {
  const AccountTransactionTile({
    super.key,
    required this.title,
    required this.subtitle,
    required this.amountLabel,
    required this.isWithdrawal,
  });

  final String title;
  final String subtitle;
  final String amountLabel;
  final bool isWithdrawal;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.extension<AppColors>()!;

    return Card(
      margin: EdgeInsets.zero,
      child: ListTile(
        dense: true,
        leading: Icon(isWithdrawal ? Icons.north_west : Icons.south_east),
        title: Text(title),
        subtitle: Text(subtitle),
        trailing: Text(
          amountLabel,
          style: theme.textTheme.titleSmall?.copyWith(color: isWithdrawal ? colors.expense : colors.income),
        ),
      ),
    );
  }
}
