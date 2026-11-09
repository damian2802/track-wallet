import 'package:flutter/material.dart';

/// One category row. [onDelete] is null for categories that can't be deleted.
class CategoryTile extends StatelessWidget {
  const CategoryTile({
    super.key,
    required this.name,
    required this.subtitle,
    required this.isDefault,
    required this.onTap,
    required this.onDelete,
  });

  final String name;
  final String subtitle;
  final bool isDefault;
  final VoidCallback onTap;
  final VoidCallback? onDelete;

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;

    return Card(
      child: ListTile(
        onTap: onTap,
        title: Row(
          children: [
            Flexible(child: Text(name, overflow: TextOverflow.ellipsis)),
            if (isDefault) ...[
              const SizedBox(width: 8),
              Text('Default', style: textTheme.labelSmall),
            ],
          ],
        ),
        subtitle: Text(subtitle),
        trailing: onDelete == null
            ? null
            : IconButton(
                tooltip: 'Delete',
                icon: const Icon(Icons.delete_outline),
                onPressed: onDelete,
              ),
      ),
    );
  }
}
