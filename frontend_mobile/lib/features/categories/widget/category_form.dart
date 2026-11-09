import 'package:flutter/material.dart';

import '../../../shared/widget/submit_button.dart';

/// Pure add/edit category form. All state and validators come in as params.
class CategoryForm extends StatelessWidget {
  const CategoryForm({
    super.key,
    required this.formKey,
    required this.title,
    required this.nameController,
    required this.nameMaxLength,
    required this.nameValidator,
    required this.typeOptions,
    required this.type,
    required this.onTypeChanged,
    required this.typeValidator,
    required this.typeHint,
    required this.typeWarning,
    required this.isSubmitting,
    required this.submitLabel,
    required this.onSubmit,
  });

  final GlobalKey<FormState> formKey;
  final String title;
  final TextEditingController nameController;
  final int nameMaxLength;
  final FormFieldValidator<String> nameValidator;
  final List<({String value, String label})> typeOptions;
  final String? type;

  /// Null when the type can't be changed.
  final ValueChanged<String?>? onTypeChanged;
  final FormFieldValidator<String> typeValidator;
  final String? typeHint;
  final String? typeWarning;
  final bool isSubmitting;
  final String submitLabel;
  final VoidCallback onSubmit;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Form(
      key: formKey,
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(title, style: theme.textTheme.titleLarge),
            const SizedBox(height: 20),
            TextFormField(
              controller: nameController,
              enabled: !isSubmitting,
              maxLength: nameMaxLength,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(labelText: 'Name'),
              validator: nameValidator,
            ),
            const SizedBox(height: 8),
            DropdownButtonFormField<String>(
              initialValue: type,
              decoration: InputDecoration(labelText: 'Type', helperText: typeHint),
              items: [
                for (final option in typeOptions)
                  DropdownMenuItem(value: option.value, child: Text(option.label)),
              ],
              onChanged: isSubmitting ? null : onTypeChanged,
              validator: typeValidator,
            ),
            if (typeWarning != null) ...[
              const SizedBox(height: 8),
              Text(
                typeWarning!,
                style: theme.textTheme.bodySmall?.copyWith(color: theme.colorScheme.tertiary),
              ),
            ],
            const SizedBox(height: 16),
            SubmitButton(label: submitLabel, isSubmitting: isSubmitting, onPressed: onSubmit),
          ],
        ),
      ),
    );
  }
}
