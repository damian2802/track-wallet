import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../provider/valuation_form_provider.dart';
import '../widget/valuation_form.dart';

/// Bottom-sheet content for "Update value". Reads its own scoped
/// ValuationFormProvider (created by AccountDetailScreen) and owns the date
/// picker, closing the sheet and snackbars.
class ValuationFormSheet extends StatelessWidget {
  const ValuationFormSheet({super.key});

  @override
  Widget build(BuildContext context) {
    final form = context.watch<ValuationFormProvider>();

    return Padding(
      padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + MediaQuery.viewInsetsOf(context).bottom),
      child: ValuationForm(
        formKey: form.formKey,
        title: form.title,
        valueController: form.valueController,
        valueValidator: form.validateValue,
        dateLabel: form.dateLabel,
        onPickDate: () => _pickDate(context, form),
        isSubmitting: form.isSubmitting,
        onSubmit: () => _submit(context, form),
      ),
    );
  }

  Future<void> _pickDate(BuildContext context, ValuationFormProvider form) async {
    final picked = await showDatePicker(
      context: context,
      initialDate: form.date,
      firstDate: DateTime(2000),
      lastDate: DateTime.now(),
    );
    if (picked != null) form.setDate(picked);
  }

  Future<void> _submit(BuildContext context, ValuationFormProvider form) async {
    final saved = await form.handleSubmit();
    if (!context.mounted) return;
    if (saved) {
      Navigator.pop(context);
    } else if (form.errorMessage != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(form.errorMessage!)));
    }
  }
}
