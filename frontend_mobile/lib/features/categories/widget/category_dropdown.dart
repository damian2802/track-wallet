import 'package:flutter/material.dart';

/// A category picker with Income / Expense / Saving headings. Pure UI: the
/// options come from `categoryOptionsFor` (an entry with a null id is a heading).
class CategoryDropdown extends StatelessWidget {
  const CategoryDropdown({
    super.key,
    required this.options,
    required this.value,
    required this.onChanged,
    required this.enabled,
    this.validator,
  });

  final List<({int? id, String label})> options;
  final int? value;
  final ValueChanged<int?> onChanged;
  final bool enabled;
  final FormFieldValidator<int>? validator;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return DropdownButtonFormField<int>(
      initialValue: value,
      decoration: const InputDecoration(labelText: 'Category'),
      items: [
        for (final option in options)
          option.id == null
              ? DropdownMenuItem<int>(
                  enabled: false,
                  child: Text(
                    option.label,
                    style: theme.textTheme.labelLarge?.copyWith(color: theme.colorScheme.primary),
                  ),
                )
              : DropdownMenuItem<int>(
                  value: option.id,
                  child: Padding(padding: const EdgeInsets.only(left: 12), child: Text(option.label)),
                ),
      ],
      // Show the picked category without the heading indent.
      selectedItemBuilder: (context) => [for (final option in options) Text(option.label)],
      onChanged: enabled ? onChanged : null,
      validator: validator,
    );
  }
}
