import 'package:flutter/material.dart';

import '../../../shared/widget/submit_button.dart';

/// Pure add/edit car form. All state and validators come in as params.
class VehicleForm extends StatelessWidget {
  const VehicleForm({
    super.key,
    required this.formKey,
    required this.title,
    required this.nameController,
    required this.nameMaxLength,
    required this.nameValidator,
    required this.plateController,
    required this.plateMaxLength,
    required this.plateValidator,
    required this.fuelTypeOptions,
    required this.fuelType,
    required this.onFuelTypeChanged,
    required this.tankController,
    required this.tankValidator,
    required this.isEditing,
    required this.archiveLabel,
    required this.archiveHint,
    required this.canDelete,
    required this.deleteHint,
    required this.onToggleArchive,
    required this.onDelete,
    required this.isSubmitting,
    required this.submitLabel,
    required this.onSubmit,
  });

  final GlobalKey<FormState> formKey;
  final String title;
  final TextEditingController nameController;
  final int nameMaxLength;
  final FormFieldValidator<String> nameValidator;
  final TextEditingController plateController;
  final int plateMaxLength;
  final FormFieldValidator<String> plateValidator;
  final List<({String value, String label})> fuelTypeOptions;
  final String fuelType;
  final ValueChanged<String?> onFuelTypeChanged;
  final TextEditingController tankController;
  final FormFieldValidator<String> tankValidator;
  final bool isEditing;
  final String archiveLabel;
  final String archiveHint;
  final bool canDelete;
  final String deleteHint;
  final VoidCallback onToggleArchive;
  final VoidCallback onDelete;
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
              decoration: const InputDecoration(labelText: 'Name', hintText: 'e.g. Axia'),
              validator: nameValidator,
            ),
            const SizedBox(height: 8),
            TextFormField(
              controller: plateController,
              enabled: !isSubmitting,
              maxLength: plateMaxLength,
              decoration: const InputDecoration(labelText: 'Plate (optional)'),
              validator: plateValidator,
            ),
            const SizedBox(height: 8),
            DropdownButtonFormField<String>(
              initialValue: fuelType,
              decoration: const InputDecoration(labelText: 'Fuel'),
              items: [
                for (final option in fuelTypeOptions)
                  DropdownMenuItem<String>(value: option.value, child: Text(option.label)),
              ],
              onChanged: isSubmitting ? null : onFuelTypeChanged,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: tankController,
              enabled: !isSubmitting,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(
                labelText: 'Tank size (optional)',
                helperText: 'For the full-tank cost and to catch typos in liters',
                suffixText: 'L',
              ),
              validator: tankValidator,
            ),
            if (isEditing) ...[
              const SizedBox(height: 16),
              const Divider(height: 1),
              const SizedBox(height: 8),
              Row(
                children: [
                  OutlinedButton(onPressed: isSubmitting ? null : onToggleArchive, child: Text(archiveLabel)),
                  if (canDelete) ...[
                    const SizedBox(width: 8),
                    TextButton(
                      onPressed: isSubmitting ? null : onDelete,
                      style: TextButton.styleFrom(foregroundColor: theme.colorScheme.error),
                      child: const Text('Delete car'),
                    ),
                  ],
                ],
              ),
              Text(archiveHint, style: theme.textTheme.bodySmall),
              if (deleteHint.isNotEmpty) Text(deleteHint, style: theme.textTheme.bodySmall),
            ],
            const SizedBox(height: 16),
            SubmitButton(label: submitLabel, isSubmitting: isSubmitting, onPressed: onSubmit),
          ],
        ),
      ),
    );
  }
}
