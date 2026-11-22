import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../model/recurring_item.dart';
import '../provider/recurring_form_provider.dart';
import '../utils/recurring_view.dart';
import '../widget/recurring_form.dart';

/// Bottom-sheet content for adding/editing a recurring item. Reads its own
/// scoped RecurringFormProvider (created by RecurringScreen) and owns closing
/// the sheet and showing errors.
class RecurringFormSheet extends StatelessWidget {
  const RecurringFormSheet({super.key});

  @override
  Widget build(BuildContext context) {
    final form = context.watch<RecurringFormProvider>();

    return Padding(
      padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + MediaQuery.viewInsetsOf(context).bottom),
      child: RecurringForm(
        formKey: form.formKey,
        title: form.title,
        descriptionController: form.descriptionController,
        descriptionMaxLength: recurringDescriptionMaxLength,
        descriptionValidator: form.validateDescription,
        categoryOptions: form.categoryOptions,
        categoryId: form.categoryId,
        onCategoryChanged: form.setCategoryId,
        categoryValidator: form.validateCategory,
        amountController: form.amountController,
        amountValidator: form.validateAmount,
        showAccount: form.showAccount,
        accountOptions: form.accountOptions,
        accountId: form.accountId,
        onAccountChanged: form.setAccountId,
        noAccounts: form.noAccounts,
        frequencyOptions: form.frequencyOptions,
        frequency: form.frequency,
        onFrequencyChanged: form.setFrequency,
        isYearly: form.isYearly,
        dayLabel: form.dayLabel,
        dayOptions: form.dayOptions,
        day: form.day,
        onDayChanged: form.setDay,
        monthOptions: form.monthOptions,
        monthOfYear: form.monthOfYear,
        onMonthOfYearChanged: form.setMonthOfYear,
        dayHint: form.dayHint,
        yearOptions: form.yearOptions,
        startMonth: form.startMonth,
        onStartMonthChanged: form.setStartMonth,
        startYear: form.startYear,
        onStartYearChanged: form.setStartYear,
        endsOptions: form.endsOptions,
        ends: form.ends,
        onEndsChanged: form.setEnds,
        showEndPicker: form.ends == RecurringEnds.on,
        endMonth: form.endMonth,
        onEndMonthChanged: form.setEndMonth,
        endYear: form.endYear,
        onEndYearChanged: form.setEndYear,
        showPayments: form.ends == RecurringEnds.after,
        paymentsController: form.paymentsController,
        paymentsValidator: form.validatePayments,
        paymentsHint: form.paymentsHint,
        summary: form.summary,
        scheduleProblem: form.scheduleProblem,
        changesHint: form.changesHint,
        isSubmitting: form.isSubmitting,
        submitLabel: form.submitLabel,
        onSubmit: () => _submit(context, form),
      ),
    );
  }

  Future<void> _submit(BuildContext context, RecurringFormProvider form) async {
    final saved = await form.handleSubmit();
    if (!context.mounted) return;
    if (saved) {
      Navigator.pop(context);
    } else if (form.errorMessage != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(form.errorMessage!)));
    }
  }
}
