import 'package:flutter/material.dart';

import '../../../core/theme/app_theme.dart';
import '../utils/category_chart.dart';

/// Every category, largest first, with its amount and share: the figures
/// behind the donut. Tapping a row highlights its slice.
class CategoryBreakdownList extends StatelessWidget {
  const CategoryBreakdownList({super.key, required this.rows, required this.onSelect});

  final List<({BreakdownRow row, bool isActive})> rows;
  final ValueChanged<int> onSelect;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.extension<AppColors>()!;

    return Card(
      margin: EdgeInsets.zero,
      child: Column(
        children: [
          for (final (index, item) in rows.indexed) ...[
            if (index > 0) const Divider(height: 1),
            ListTile(
              dense: true,
              selected: item.isActive,
              onTap: () => onSelect(item.row.sliceId),
              leading: CircleAvatar(radius: 6, backgroundColor: colors.chartColor(item.row.colorSlot)),
              minLeadingWidth: 12,
              title: Text(item.row.label),
              subtitle: Text(item.row.countLabel),
              trailing: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(item.row.amountLabel, style: theme.textTheme.titleSmall),
                  Text(item.row.shareLabel, style: theme.textTheme.bodySmall),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}
