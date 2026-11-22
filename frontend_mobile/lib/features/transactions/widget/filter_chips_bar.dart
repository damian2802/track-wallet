import 'package:flutter/material.dart';

/// Active filters as removable chips, and "Clear all". Pure UI.
class FilterChipsBar extends StatelessWidget {
  const FilterChipsBar({
    super.key,
    required this.chips,
    required this.onRemove,
    required this.onClearAll,
  });

  final List<({String key, String label})> chips;
  final ValueChanged<String> onRemove;
  final VoidCallback onClearAll;

  @override
  Widget build(BuildContext context) {
    return Wrap(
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
    );
  }
}
