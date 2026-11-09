import 'package:flutter/material.dart';

import '../../../core/theme/app_theme.dart';
import '../../categories/model/category.dart';
import '../../categories/widget/category_kind_icon.dart';

/// One swipe-to-delete transaction row. Pure UI: the screen decides what
/// tapping, confirming and dismissing do.
class TransactionTile extends StatelessWidget {
  const TransactionTile({
    super.key,
    required this.id,
    required this.title,
    required this.subtitle,
    required this.amountLabel,
    required this.kind,
    required this.onTap,
    required this.onConfirmDelete,
    required this.onDismissed,
  });

  final int id;
  final String title;
  final String subtitle;
  final String amountLabel;
  final CategoryKind kind;
  final VoidCallback onTap;
  final Future<bool> Function() onConfirmDelete;
  final VoidCallback onDismissed;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final colors = Theme.of(context).extension<AppColors>()!;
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
      child: Card(
        child: ListTile(
          onTap: onTap,
          leading: CategoryKindIcon(kind: kind),
          title: Text(title),
          subtitle: Text(subtitle),
          trailing: Text(
            amountLabel,
            style: TextStyle(fontWeight: FontWeight.bold, color: amountColor),
          ),
        ),
      ),
    );
  }
}
