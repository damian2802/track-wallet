import 'package:flutter/material.dart';

/// A titled block on the dashboard with a link to its full screen.
class DashboardSection extends StatelessWidget {
  const DashboardSection({
    super.key,
    required this.title,
    required this.note,
    this.actionLabel,
    this.onAction,
    this.trailing,
    required this.child,
  });

  final String title;

  /// Small line under the title, e.g. "All cars · November 2026".
  final String note;
  /// A link on the right (e.g. "All accounts"); left out when [trailing] is given.
  final String? actionLabel;
  final VoidCallback? onAction;

  /// Something else on the right of the title, e.g. a switch.
  final Widget? trailing;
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
            if (trailing != null)
              trailing!
            else if (actionLabel != null)
              TextButton(onPressed: onAction, child: Text(actionLabel!)),
          ],
        ),
        const SizedBox(height: 8),
        child,
      ],
    );
  }
}
