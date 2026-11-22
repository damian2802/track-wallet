import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../provider/transaction_filter_form_provider.dart';
import '../widget/transaction_filter_form.dart';

/// Bottom-sheet content for the transaction filters. Reads its own scoped
/// TransactionFilterFormProvider (created by TransactionScreen) and owns the
/// date pickers, closing the sheet and showing problems.
class TransactionFilterSheet extends StatelessWidget {
  const TransactionFilterSheet({super.key});

  @override
  Widget build(BuildContext context) {
    final form = context.watch<TransactionFilterFormProvider>();
    final draft = form.draft;

    return Padding(
      padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + MediaQuery.viewInsetsOf(context).bottom),
      child: TransactionFilterForm(
        formKey: form.formKey,
        typeOptions: form.typeOptions,
        type: draft.type,
        onTypeChanged: form.setType,
        categoryGroups: form.categoryGroups,
        onToggleCategory: form.handleToggleCategory,
        periodOptions: form.periodOptions,
        period: draft.period,
        onPeriodChanged: form.setPeriod,
        showCustomDates: form.showCustomDates,
        fromLabel: form.fromLabel,
        toLabel: form.toLabel,
        onPickFrom: () => _pickDate(context, draft.from, form.setFrom),
        onPickTo: () => _pickDate(context, draft.to, form.setTo),
        minController: form.minController,
        maxController: form.maxController,
        amountValidator: form.validateAmount,
        sourceOptions: form.sourceOptions,
        source: draft.source,
        onSourceChanged: form.setSource,
        accountOptions: form.accountOptions,
        accountId: draft.savingAccountId,
        onAccountChanged: form.setSavingAccountId,
        carOptions: form.carOptions,
        carId: draft.vehicleId,
        onCarChanged: form.setVehicleId,
        onReset: form.handleReset,
        onApply: () => _apply(context, form),
        onClose: () => Navigator.pop(context),
      ),
    );
  }

  Future<void> _pickDate(BuildContext context, DateTime? current, ValueChanged<DateTime> onPicked) async {
    final picked = await showDatePicker(
      context: context,
      initialDate: current ?? DateTime.now(),
      firstDate: DateTime(2000),
      lastDate: DateTime(DateTime.now().year + 5),
    );
    if (picked != null) onPicked(picked);
  }

  Future<void> _apply(BuildContext context, TransactionFilterFormProvider form) async {
    final applied = await form.handleApply();
    if (!context.mounted) return;
    if (applied) {
      Navigator.pop(context);
    } else if (form.errorMessage != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(form.errorMessage!)));
    }
  }
}
