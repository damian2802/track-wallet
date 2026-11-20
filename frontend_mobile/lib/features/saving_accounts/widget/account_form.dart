import 'package:flutter/material.dart';

import '../../../shared/widget/submit_button.dart';

/// Pure add/edit account form. All state and validators come in as params.
class AccountForm extends StatelessWidget {
  const AccountForm({
    super.key,
    required this.formKey,
    required this.title,
    required this.nameController,
    required this.nameMaxLength,
    required this.nameValidator,
    required this.accountTypeOptions,
    required this.accountType,
    required this.onAccountTypeChanged,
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
  final List<({String value, String label})> accountTypeOptions;
  final String accountType;
  final ValueChanged<String?> onAccountTypeChanged;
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
              decoration: const InputDecoration(labelText: 'Name', hintText: 'e.g. ASNB'),
              validator: nameValidator,
            ),
            const SizedBox(height: 8),
            DropdownButtonFormField<String>(
              initialValue: accountType,
              decoration: const InputDecoration(
                labelText: 'Type',
                helperText: 'Savings for a bank account like BSN, Investment for ASNB or stocks',
              ),
              items: [
                for (final option in accountTypeOptions)
                  DropdownMenuItem<String>(value: option.value, child: Text(option.label)),
              ],
              onChanged: isSubmitting ? null : onAccountTypeChanged,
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
                      child: const Text('Delete account'),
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
