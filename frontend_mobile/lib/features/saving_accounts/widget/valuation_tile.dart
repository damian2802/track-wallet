import 'package:flutter/material.dart';

/// A value typed in for an account, with a delete button.
class ValuationTile extends StatelessWidget {
  const ValuationTile({
    super.key,
    required this.dateLabel,
    required this.valueLabel,
    required this.isDeleting,
    required this.onDelete,
  });

  final String dateLabel;
  final String valueLabel;
  final bool isDeleting;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: EdgeInsets.zero,
      child: ListTile(
        dense: true,
        leading: const Icon(Icons.show_chart),
        title: Text(valueLabel),
        subtitle: Text(dateLabel),
        trailing: IconButton(
          tooltip: 'Delete',
          icon: const Icon(Icons.delete_outline),
          onPressed: isDeleting ? null : onDelete,
        ),
      ),
    );
  }
}
