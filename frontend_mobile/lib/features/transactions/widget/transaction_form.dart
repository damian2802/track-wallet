import 'package:flutter/material.dart';

import '../../../shared/widget/submit_button.dart';
import 'fuel_fields.dart';
import 'saving_fields.dart';

/// Pure add/edit transaction form. All state and validators come in as params.
class TransactionForm extends StatelessWidget {
  const TransactionForm({
    super.key,
    required this.formKey,
    required this.title,
    required this.categoryOptions,
    required this.categoryId,
    required this.onCategoryChanged,
    required this.categoryValidator,
    required this.fuelFields,
    required this.savingFields,
    required this.descriptionController,
    required this.descriptionValidator,
    required this.amountController,
    required this.amountValidator,
    required this.dateLabel,
    required this.onPickDate,
    required this.isSubmitting,
    required this.submitLabel,
    required this.onSubmit,
  });

  final GlobalKey<FormState> formKey;
  final String title;
  /// Entries with a null id are group headings.
  final List<({int? id, String label})> categoryOptions;
  final int? categoryId;
  final ValueChanged<int?> onCategoryChanged;
  final FormFieldValidator<int> categoryValidator;

  /// Shown under the category when it's the Fuel category; null hides it.
  final FuelFields? fuelFields;

  /// Shown under the category when it's a Saving category; null hides it.
  final SavingFields? savingFields;
  final TextEditingController descriptionController;
  final FormFieldValidator<String> descriptionValidator;
  final TextEditingController amountController;
  final FormFieldValidator<String> amountValidator;
  final String dateLabel;
  final VoidCallback onPickDate;
  final bool isSubmitting;
  final String submitLabel;
  final VoidCallback onSubmit;

  @override
  Widget build(BuildContext context) {
    return Form(
      key: formKey,
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(title, style: Theme.of(context).textTheme.titleLarge),
            const SizedBox(height: 20),
            DropdownButtonFormField<int>(
              initialValue: categoryId,
              decoration: const InputDecoration(
                labelText: 'Category',
              ),
              items: [
                for (final option in categoryOptions)
                  option.id == null
                      ? DropdownMenuItem<int>(
                          enabled: false,
                          child: Text(
                            option.label,
                            style: Theme.of(context).textTheme.labelLarge?.copyWith(
                                  color: Theme.of(context).colorScheme.primary,
                                ),
                          ),
                        )
                      : DropdownMenuItem<int>(
                          value: option.id,
                          child: Padding(
                            padding: const EdgeInsets.only(left: 12),
                            child: Text(option.label),
                          ),
                        ),
              ],
              // Show the picked category without the heading indent.
              selectedItemBuilder: (context) => [
                for (final option in categoryOptions) Text(option.label),
              ],
              onChanged: isSubmitting ? null : onCategoryChanged,
              validator: categoryValidator,
            ),
            if (fuelFields != null) ...[
              const SizedBox(height: 16),
              fuelFields!,
            ],
            if (savingFields != null) ...[
              const SizedBox(height: 16),
              savingFields!,
            ],
            const SizedBox(height: 16),
            TextFormField(
              controller: descriptionController,
              enabled: !isSubmitting,
              decoration: const InputDecoration(
                labelText: 'Description',
              ),
              validator: descriptionValidator,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: amountController,
              enabled: !isSubmitting,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(
                labelText: 'Amount',
                prefixText: 'RM ',
              ),
              validator: amountValidator,
            ),
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: isSubmitting ? null : onPickDate,
              icon: const Icon(Icons.calendar_today),
              label: Text('Date: $dateLabel'),
            ),
            const SizedBox(height: 16),
            SubmitButton(
              label: submitLabel,
              isSubmitting: isSubmitting,
              onPressed: onSubmit,
            ),
          ],
        ),
      ),
    );
  }
}
