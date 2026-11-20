import 'package:flutter/material.dart';

import '../../../core/theme/app_theme.dart';
import '../utils/account_view.dart';

/// An account in the Accounts list: what it's worth and its gain. Tap opens
/// its details; the edit button opens the form.
class AccountTile extends StatelessWidget {
  const AccountTile({
    super.key,
    required this.name,
    required this.summary,
    required this.valueLabel,
    required this.gainLabel,
    required this.trend,
    required this.isArchived,
    required this.onTap,
    required this.onEdit,
  });

  final String name;
  final String summary;
  final String valueLabel;
  final String gainLabel;
  final GainTrend trend;
  final bool isArchived;
  final VoidCallback onTap;
  final VoidCallback onEdit;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.extension<AppColors>()!;
    final gainColor = switch (trend) {
      GainTrend.up => colors.income,
      GainTrend.down => colors.expense,
      GainTrend.flat => theme.colorScheme.onSurfaceVariant,
    };

    return Card(
      child: ListTile(
        onTap: onTap,
        leading: const Icon(Icons.savings),
        title: Row(
          children: [
            Flexible(child: Text(name)),
            if (isArchived) ...[
              const SizedBox(width: 8),
              const Chip(label: Text('Archived'), visualDensity: VisualDensity.compact),
            ],
          ],
        ),
        subtitle: Text(summary),
        trailing: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(valueLabel, style: theme.textTheme.titleSmall),
                Text(gainLabel, style: theme.textTheme.bodySmall?.copyWith(color: gainColor)),
              ],
            ),
            IconButton(tooltip: 'Edit', icon: const Icon(Icons.edit), onPressed: onEdit),
          ],
        ),
      ),
    );
  }
}
