import 'package:flutter/material.dart';

import '../../../core/theme/app_theme.dart';
import '../../saving_accounts/utils/account_view.dart';

/// Read-only card listing each account with what it's worth and its gain.
class AccountSummaryList extends StatelessWidget {
  const AccountSummaryList({super.key, required this.rows});

  final List<AccountRow> rows;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.extension<AppColors>()!;

    return Card(
      margin: EdgeInsets.zero,
      child: Column(
        children: [
          for (final (index, row) in rows.indexed) ...[
            if (index > 0) const Divider(height: 1),
            ListTile(
              dense: true,
              title: Text(row.account.name),
              subtitle: Text(row.summary),
              trailing: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(row.valueLabel, style: theme.textTheme.titleSmall),
                  Text(
                    row.gainLabel,
                    style: theme.textTheme.bodySmall?.copyWith(
                      color: switch (row.trend) {
                        GainTrend.up => colors.income,
                        GainTrend.down => colors.expense,
                        GainTrend.flat => theme.colorScheme.onSurfaceVariant,
                      },
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}
