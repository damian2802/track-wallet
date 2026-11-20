import 'package:flutter/material.dart';

/// A titled block on the dashboard with a link to its full screen.
class DashboardSection extends StatelessWidget {
  const DashboardSection({
    super.key,
    required this.title,
    required this.note,
    required this.actionLabel,
    required this.onAction,
    required this.child,
  });

  final String title;

  /// Small line under the title, e.g. "All cars · November 2026".
  final String note;
  final String actionLabel;
  final VoidCallback onAction;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: theme.textTheme.titleMedium),
                  Text(note, style: theme.textTheme.bodySmall),
                ],
              ),
            ),
            TextButton(onPressed: onAction, child: Text(actionLabel)),
          ],
        ),
        const SizedBox(height: 8),
        child,
      ],
    );
  }
}
