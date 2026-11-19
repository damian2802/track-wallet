import 'package:flutter/material.dart';

/// A small card with a title, a big value and an optional hint line.
class StatCard extends StatelessWidget {
  const StatCard({super.key, required this.title, required this.value, this.hint = ''});

  final String title;
  final String value;
  final String hint;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(title, style: theme.textTheme.labelMedium?.copyWith(color: theme.colorScheme.primary)),
            const SizedBox(height: 4),
            Text(value, style: theme.textTheme.titleLarge),
            if (hint.isNotEmpty) ...[
              const SizedBox(height: 2),
              Text(hint, style: theme.textTheme.bodySmall, maxLines: 2, overflow: TextOverflow.ellipsis),
            ],
          ],
        ),
      ),
    );
  }
}
