import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../provider/category_delete_provider.dart';
import '../widget/category_delete_form.dart';

/// Dialog content for deleting a category. Reads its own scoped
/// CategoryDeleteProvider (created by CategoryScreen) and closes itself on success.
class CategoryDeleteDialog extends StatelessWidget {
  const CategoryDeleteDialog({super.key});

  @override
  Widget build(BuildContext context) {
    final remover = context.watch<CategoryDeleteProvider>();

    return CategoryDeleteForm(
      title: remover.title,
      message: remover.message,
      hasTransactions: remover.hasTransactions,
      choice: remover.choice,
      onChoiceChanged: remover.setChoice,
      canMove: remover.canMove,
      moveOptions: remover.moveOptions,
      reassignTo: remover.reassignTo,
      onReassignChanged: remover.setReassignTo,
      noMoveTargetLabel: remover.noMoveTargetLabel,
      deleteWarning: remover.deleteWarning,
      errorMessage: remover.errorMessage,
      confirmLabel: remover.confirmLabel,
      canConfirm: remover.canConfirm,
      isDeleting: remover.isDeleting,
      onConfirm: () => _confirm(context, remover),
      onCancel: () => Navigator.pop(context),
    );
  }

  Future<void> _confirm(BuildContext context, CategoryDeleteProvider remover) async {
    final deleted = await remover.handleDelete();
    if (deleted && context.mounted) Navigator.pop(context);
  }
}
