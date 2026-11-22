import 'package:flutter/material.dart';

import '../../../core/theme/app_theme.dart';
import '../../categories/model/category.dart';

/// Read-only card listing the recurring items coming up, soonest first.
class UpcomingList extends StatelessWidget {
  const UpcomingList({super.key, required this.rows, required this.emptyLabel});

  final List<({int id, String title, String subtitle, String amountLabel, CategoryKind kind})> rows;
  final String emptyLabel;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.extension<AppColors>()!;

    if (rows.isEmpty) return Text(emptyLabel, style: theme.textTheme.bodyMedium);

    return Card(
      margin: EdgeInsets.zero,
      child: Column(
        children: [
          for (final (index, row) in rows.indexed) ...[
            if (index > 0) const Divider(height: 1),
            ListTile(
              dense: true,
              title: Text(row.title),
              subtitle: Text(row.subtitle),
              trailing: Text(
                row.amountLabel,
                style: theme.textTheme.titleSmall?.copyWith(
                  color: switch (row.kind) {
                    CategoryKind.income => colors.income,
                    CategoryKind.expense => colors.expense,
                    CategoryKind.saving => colors.saving,
                  },
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
