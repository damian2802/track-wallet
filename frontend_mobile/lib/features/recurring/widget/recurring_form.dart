import 'package:flutter/material.dart';

import '../../../shared/widget/submit_button.dart';
import '../../categories/widget/category_dropdown.dart';
import '../utils/recurring_view.dart';

typedef IntOption = ({int value, String label});

/// Pure add/edit recurring form. All state, options and validators come in as params.
class RecurringForm extends StatelessWidget {
  const RecurringForm({
    super.key,
    required this.formKey,
    required this.title,
    required this.descriptionController,
    required this.descriptionMaxLength,
    required this.descriptionValidator,
    required this.categoryOptions,
    required this.categoryId,
    required this.onCategoryChanged,
    required this.categoryValidator,
    required this.amountController,
    required this.amountValidator,
    required this.showAccount,
    required this.accountOptions,
    required this.accountId,
    required this.onAccountChanged,
    required this.noAccounts,
    required this.frequencyOptions,
    required this.frequency,
    required this.onFrequencyChanged,
    required this.isYearly,
    required this.dayLabel,
    required this.dayOptions,
    required this.day,
    required this.onDayChanged,
    required this.monthOptions,
    required this.monthOfYear,
    required this.onMonthOfYearChanged,
    required this.dayHint,
    required this.yearOptions,
    required this.startMonth,
    required this.onStartMonthChanged,
    required this.startYear,
    required this.onStartYearChanged,
    required this.endsOptions,
    required this.ends,
    required this.onEndsChanged,
    required this.showEndPicker,
    required this.endMonth,
    required this.onEndMonthChanged,
    required this.endYear,
    required this.onEndYearChanged,
    required this.showPayments,
    required this.paymentsController,
    required this.paymentsValidator,
    required this.paymentsHint,
    required this.summary,
    required this.scheduleProblem,
    required this.changesHint,
    required this.isSubmitting,
    required this.submitLabel,
    required this.onSubmit,
  });

  final GlobalKey<FormState> formKey;
  final String title;
  final TextEditingController descriptionController;
  final int descriptionMaxLength;
  final FormFieldValidator<String> descriptionValidator;
  final List<({int? id, String label})> categoryOptions;
  final int? categoryId;
  final ValueChanged<int?> onCategoryChanged;
  final FormFieldValidator<int> categoryValidator;
  final TextEditingController amountController;
  final FormFieldValidator<String> amountValidator;
  final bool showAccount;
  final List<({int? id, String label})> accountOptions;
  final int? accountId;
  final ValueChanged<int?> onAccountChanged;
  final bool noAccounts;
  final List<({String value, String label})> frequencyOptions;
  final String frequency;
  final ValueChanged<String?> onFrequencyChanged;
  final bool isYearly;
  final String dayLabel;
  final List<IntOption> dayOptions;
  final int day;
  final ValueChanged<int?> onDayChanged;
  final List<IntOption> monthOptions;
  final int monthOfYear;
  final ValueChanged<int?> onMonthOfYearChanged;
  final String dayHint;
  final List<IntOption> yearOptions;
  final int startMonth;
  final ValueChanged<int?> onStartMonthChanged;
  final int startYear;
  final ValueChanged<int?> onStartYearChanged;
  final List<({RecurringEnds value, String label})> endsOptions;
  final RecurringEnds ends;
  final ValueChanged<RecurringEnds?> onEndsChanged;
  final bool showEndPicker;
  final int? endMonth;
  final ValueChanged<int?> onEndMonthChanged;
  final int? endYear;
  final ValueChanged<int?> onEndYearChanged;
  final bool showPayments;
  final TextEditingController paymentsController;
  final FormFieldValidator<String> paymentsValidator;
  final String paymentsHint;
  final String summary;
  final String? scheduleProblem;
  final String changesHint;
  final bool isSubmitting;
  final String submitLabel;
  final VoidCallback onSubmit;

  Widget _intDropdown({
    required String label,
    required List<IntOption> options,
    required int? value,
    required ValueChanged<int?> onChanged,
    String? hint,
  }) =>
      DropdownButtonFormField<int>(
        // A key per value so a changed value from the provider shows up.
        key: ValueKey('$label-$value'),
        initialValue: value,
        isExpanded: true,
        decoration: InputDecoration(labelText: label),
        hint: hint == null ? null : Text(hint),
        items: [for (final o in options) DropdownMenuItem<int>(value: o.value, child: Text(o.label))],
        onChanged: isSubmitting ? null : onChanged,
      );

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
              controller: descriptionController,
              enabled: !isSubmitting,
              maxLength: descriptionMaxLength,
              decoration: const InputDecoration(labelText: 'Description', hintText: 'e.g. Umobile, PTPTN, Salary'),
              validator: descriptionValidator,
            ),
            const SizedBox(height: 8),
            CategoryDropdown(
              options: categoryOptions,
              value: categoryId,
              onChanged: onCategoryChanged,
              enabled: !isSubmitting,
              validator: categoryValidator,
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: amountController,
              enabled: !isSubmitting,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(labelText: 'Amount', prefixText: 'RM '),
              validator: amountValidator,
            ),
            if (showAccount) ...[
              const SizedBox(height: 16),
              DropdownButtonFormField<int?>(
                initialValue: accountId,
                decoration: const InputDecoration(labelText: 'Account'),
                items: [
                  for (final option in accountOptions)
                    DropdownMenuItem<int?>(value: option.id, child: Text(option.label)),
                ],
                onChanged: isSubmitting ? null : onAccountChanged,
              ),
              if (noAccounts) ...[
                const SizedBox(height: 4),
                Text('No accounts yet. Add ASNB, Moomoo, BSN... on the Accounts screen.',
                    style: theme.textTheme.bodySmall),
              ],
            ],
            const SizedBox(height: 16),
            DropdownButtonFormField<String>(
              initialValue: frequency,
              decoration: const InputDecoration(labelText: 'Repeats'),
              items: [
                for (final o in frequencyOptions) DropdownMenuItem<String>(value: o.value, child: Text(o.label)),
              ],
              onChanged: isSubmitting ? null : onFrequencyChanged,
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  flex: 2,
                  child: _intDropdown(label: dayLabel, options: dayOptions, value: day, onChanged: onDayChanged),
                ),
                if (isYearly) ...[
                  const SizedBox(width: 12),
                  Expanded(
                    flex: 3,
                    child: _intDropdown(
                      label: 'Month',
                      options: monthOptions,
                      value: monthOfYear,
                      onChanged: onMonthOfYearChanged,
                    ),
                  ),
                ],
              ],
            ),
            if (dayHint.isNotEmpty) ...[
              const SizedBox(height: 4),
              Text(dayHint, style: theme.textTheme.bodySmall),
            ],
            const SizedBox(height: 16),
            Row(
              children: [
                if (!isYearly) ...[
                  Expanded(
                    flex: 3,
                    child: _intDropdown(
                      label: 'From month',
                      options: monthOptions,
                      value: startMonth,
                      onChanged: onStartMonthChanged,
                    ),
                  ),
                  const SizedBox(width: 12),
                ],
                Expanded(
                  flex: 2,
                  child: _intDropdown(
                    label: isYearly ? 'From year' : 'Year',
                    options: yearOptions,
                    value: startYear,
                    onChanged: onStartYearChanged,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            DropdownButtonFormField<RecurringEnds>(
              initialValue: ends,
              decoration: const InputDecoration(labelText: 'Ends'),
              items: [for (final o in endsOptions) DropdownMenuItem<RecurringEnds>(value: o.value, child: Text(o.label))],
              onChanged: isSubmitting ? null : onEndsChanged,
            ),
            if (showEndPicker) ...[
              const SizedBox(height: 16),
              Row(
                children: [
                  if (!isYearly) ...[
                    Expanded(
                      flex: 3,
                      child: _intDropdown(
                        label: 'Until month',
                        options: monthOptions,
                        value: endMonth,
                        onChanged: onEndMonthChanged,
                        hint: 'Month',
                      ),
                    ),
                    const SizedBox(width: 12),
                  ],
                  Expanded(
                    flex: 2,
                    child: _intDropdown(
                      label: isYearly ? 'Until year' : 'Year',
                      options: yearOptions,
                      value: endYear,
                      onChanged: onEndYearChanged,
                      hint: 'Year',
                    ),
                  ),
                ],
              ),
            ],
            if (showPayments) ...[
              const SizedBox(height: 16),
              TextFormField(
                controller: paymentsController,
                enabled: !isSubmitting,
                keyboardType: TextInputType.number,
                decoration: InputDecoration(labelText: 'Number of payments', helperText: paymentsHint),
                validator: paymentsValidator,
              ),
            ],
            if (scheduleProblem != null) ...[
              const SizedBox(height: 12),
              Text(scheduleProblem!, style: theme.textTheme.bodySmall?.copyWith(color: theme.colorScheme.error)),
            ],
            if (summary.isNotEmpty) ...[
              const SizedBox(height: 12),
              Card(
                margin: EdgeInsets.zero,
                color: theme.colorScheme.surfaceContainerHighest,
                child: Padding(padding: const EdgeInsets.all(12), child: Text(summary)),
              ),
            ],
            if (changesHint.isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(changesHint, style: theme.textTheme.bodySmall),
            ],
            const SizedBox(height: 16),
            SubmitButton(label: submitLabel, isSubmitting: isSubmitting, onPressed: onSubmit),
          ],
        ),
      ),
    );
  }
}
