import 'package:flutter/material.dart';

import '../../../shared/widget/submit_button.dart';

/// Pure "Update value" form: what the account is worth on a day.
class ValuationForm extends StatelessWidget {
  const ValuationForm({
    super.key,
    required this.formKey,
    required this.title,
    required this.valueController,
    required this.valueValidator,
    required this.dateLabel,
    required this.onPickDate,
    required this.isSubmitting,
    required this.onSubmit,
  });

  final GlobalKey<FormState> formKey;
  final String title;
  final TextEditingController valueController;
  final FormFieldValidator<String> valueValidator;
  final String dateLabel;
  final VoidCallback onPickDate;
  final bool isSubmitting;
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
            TextFormField(
              controller: valueController,
              enabled: !isSubmitting,
              autofocus: true,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(
                labelText: 'Worth',
                prefixText: 'RM ',
                helperText: 'From the account app or statement',
              ),
              validator: valueValidator,
            ),
            const SizedBox(height: 12),
            OutlinedButton.icon(
              onPressed: isSubmitting ? null : onPickDate,
              icon: const Icon(Icons.calendar_today),
              label: Text('Date: $dateLabel'),
            ),
            const SizedBox(height: 16),
            SubmitButton(label: 'Save value', isSubmitting: isSubmitting, onPressed: onSubmit),
          ],
        ),
      ),
    );
  }
}
