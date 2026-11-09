import 'package:flutter/material.dart';

import '../utils/category_view.dart' show DeleteChoice;

/// Pure delete dialog. When the category has transactions the user must choose
/// to move them to another category or delete them too.
class CategoryDeleteForm extends StatelessWidget {
  const CategoryDeleteForm({
    super.key,
    required this.title,
    required this.message,
    required this.hasTransactions,
    required this.choice,
    required this.onChoiceChanged,
    required this.canMove,
    required this.moveOptions,
    required this.reassignTo,
    required this.onReassignChanged,
    required this.noMoveTargetLabel,
    required this.deleteWarning,
    required this.errorMessage,
    required this.confirmLabel,
    required this.canConfirm,
    required this.isDeleting,
    required this.onConfirm,
    required this.onCancel,
  });

  final String title;
  final String message;
  final bool hasTransactions;
  final DeleteChoice? choice;
  final ValueChanged<DeleteChoice?> onChoiceChanged;
  final bool canMove;
  final List<({int id, String label})> moveOptions;
  final int? reassignTo;
  final ValueChanged<int?> onReassignChanged;
  final String noMoveTargetLabel;
  final String deleteWarning;
  final String? errorMessage;
  final String confirmLabel;
  final bool canConfirm;
  final bool isDeleting;
  final VoidCallback onConfirm;
  final VoidCallback onCancel;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;

    return AlertDialog(
      title: Text(title),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(message),
            if (hasTransactions)
              RadioGroup<DeleteChoice>(
                groupValue: choice,
                onChanged: isDeleting ? (_) {} : onChoiceChanged,
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const SizedBox(height: 8),
                    RadioListTile<DeleteChoice>(
                      value: DeleteChoice.move,
                      enabled: canMove,
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Move them to another category'),
                      subtitle: canMove ? null : Text(noMoveTargetLabel),
                    ),
                    if (canMove)
                      DropdownButtonFormField<int>(
                        initialValue: reassignTo,
                        isExpanded: true,
                        decoration: const InputDecoration(labelText: 'Move to'),
                        items: [
                          for (final option in moveOptions)
                            DropdownMenuItem(value: option.id, child: Text(option.label)),
                        ],
                        onChanged:
                            choice == DeleteChoice.move && !isDeleting ? onReassignChanged : null,
                      ),
                    RadioListTile<DeleteChoice>(
                      value: DeleteChoice.delete,
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Delete them too'),
                      subtitle: choice == DeleteChoice.delete
                          ? Text(deleteWarning, style: TextStyle(color: scheme.error))
                          : null,
                    ),
                  ],
                ),
              ),
            if (errorMessage != null) ...[
              const SizedBox(height: 12),
              Text(errorMessage!, style: theme.textTheme.bodySmall?.copyWith(color: scheme.error)),
            ],
          ],
        ),
      ),
      actions: [
        TextButton(onPressed: isDeleting ? null : onCancel, child: const Text('Cancel')),
        FilledButton(
          style: FilledButton.styleFrom(
            backgroundColor: scheme.error,
            foregroundColor: scheme.onError,
          ),
          onPressed: canConfirm ? onConfirm : null,
          child: isDeleting
              ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2))
              : Text(confirmLabel),
        ),
      ],
    );
  }
}
