import 'package:flutter/material.dart';

/// Active filters as removable chips, "Clear all", and what the filtered list
/// adds up to. Pure UI.
class FilterChipsBar extends StatelessWidget {
  const FilterChipsBar({
    super.key,
    required this.chips,
    required this.summaryLabel,
    required this.onRemove,
    required this.onClearAll,
  });

  final List<({String key, String label})> chips;
  final String summaryLabel;
  final ValueChanged<String> onRemove;
  final VoidCallback onClearAll;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (chips.isNotEmpty)
          Wrap(
            spacing: 6,
            runSpacing: 4,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              for (final chip in chips)
                InputChip(
                  label: Text(chip.label),
                  onDeleted: () => onRemove(chip.key),
                  visualDensity: VisualDensity.compact,
                ),
              TextButton(onPressed: onClearAll, child: const Text('Clear all')),
            ],
          ),
        if (summaryLabel.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 4),
            child: Text(summaryLabel, style: theme.textTheme.bodySmall),
          ),
      ],
    );
  }
}
