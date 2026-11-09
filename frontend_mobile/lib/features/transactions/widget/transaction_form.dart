import 'package:flutter/material.dart';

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
  final List<({int id, String label})> categoryOptions;
  final int? categoryId;
  final ValueChanged<int?> onCategoryChanged;
  final FormFieldValidator<int> categoryValidator;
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
                border: OutlineInputBorder(),
              ),
              items: [
                for (final option in categoryOptions)
                  DropdownMenuItem(value: option.id, child: Text(option.label)),
              ],
              onChanged: isSubmitting ? null : onCategoryChanged,
              validator: categoryValidator,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: descriptionController,
              enabled: !isSubmitting,
              decoration: const InputDecoration(
                labelText: 'Description',
                border: OutlineInputBorder(),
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
                border: OutlineInputBorder(),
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
            FilledButton(
              onPressed: isSubmitting ? null : onSubmit,
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 12),
                child: isSubmitting
                    ? const SizedBox(
                        height: 20,
                        width: 20,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      )
                    : Text(submitLabel),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
