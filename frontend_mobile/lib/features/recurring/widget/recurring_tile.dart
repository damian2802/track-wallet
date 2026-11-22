import 'package:flutter/material.dart';

import '../../../core/theme/app_theme.dart';
import '../../categories/model/category.dart';
import '../../categories/widget/category_kind_icon.dart';

/// One swipe-to-delete recurring item with an Active switch. Pure UI: the
/// screen decides what tapping, switching, confirming and dismissing do.
class RecurringTile extends StatelessWidget {
  const RecurringTile({
    super.key,
    required this.id,
    required this.title,
    required this.subtitle,
    required this.amountLabel,
    required this.nextLabel,
    required this.kind,
    required this.statusLabel,
    required this.isActive,
    required this.canToggle,
    required this.isToggling,
    required this.onTap,
    required this.onToggleActive,
    required this.onConfirmDelete,
    required this.onDismissed,
  });

  final int id;
  final String title;
  final String subtitle;
  final String amountLabel;
  final String nextLabel;
  final CategoryKind kind;
  final String? statusLabel;
  final bool isActive;
  final bool canToggle;
  final bool isToggling;
  final VoidCallback onTap;
  final VoidCallback onToggleActive;
  final Future<bool> Function() onConfirmDelete;
  final VoidCallback onDismissed;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    final colors = theme.extension<AppColors>()!;
    final amountColor = switch (kind) {
      CategoryKind.income => colors.income,
      CategoryKind.expense => colors.expense,
      CategoryKind.saving => colors.saving,
    };

    return Dismissible(
      key: ValueKey(id),
      direction: DismissDirection.endToStart,
      confirmDismiss: (_) => onConfirmDelete(),
      onDismissed: (_) => onDismissed(),
      background: Container(
        alignment: Alignment.centerRight,
        padding: const EdgeInsets.only(right: 20),
        color: scheme.error,
        child: Icon(Icons.delete, color: scheme.onError),
      ),
      child: Opacity(
        opacity: isActive ? 1 : 0.6,
        child: Card(
          child: ListTile(
            onTap: onTap,
            leading: CategoryKindIcon(kind: kind),
            title: Row(
              children: [
                Flexible(child: Text(title)),
                if (statusLabel != null) ...[
                  const SizedBox(width: 8),
                  Chip(label: Text(statusLabel!), visualDensity: VisualDensity.compact),
                ],
              ],
            ),
            subtitle: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(subtitle),
                Text(nextLabel, style: theme.textTheme.bodySmall),
              ],
            ),
            isThreeLine: true,
            trailing: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                Text(amountLabel, style: TextStyle(fontWeight: FontWeight.bold, color: amountColor)),
                Switch(
                  value: isActive,
                  onChanged: canToggle && !isToggling ? (_) => onToggleActive() : null,
                  materialTapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
