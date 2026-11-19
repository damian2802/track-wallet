import 'package:flutter/material.dart';

/// "< November 2026 >  [All time]" bar. A null callback disables its button.
class MonthFilter extends StatelessWidget {
  const MonthFilter({
    super.key,
    required this.monthLabel,
    required this.toggleLabel,
    required this.onPrevious,
    required this.onNext,
    required this.onToggle,
  });

  final String monthLabel;
  final String toggleLabel;
  final VoidCallback? onPrevious;
  final VoidCallback? onNext;
  final VoidCallback onToggle;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        child: Row(
          children: [
            IconButton(
              icon: const Icon(Icons.chevron_left),
              onPressed: onPrevious,
            ),
            Expanded(
              child: Center(
                child: Text(monthLabel, style: Theme.of(context).textTheme.titleMedium),
              ),
            ),
            IconButton(
              icon: const Icon(Icons.chevron_right),
              onPressed: onNext,
            ),
            TextButton(onPressed: onToggle, child: Text(toggleLabel)),
          ],
        ),
      ),
    );
  }
}
