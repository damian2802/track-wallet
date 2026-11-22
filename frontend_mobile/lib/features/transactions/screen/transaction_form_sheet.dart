import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../shared/widget/error_retry.dart';
import '../../../shared/widget/loading_indicator.dart';
import '../provider/transaction_form_provider.dart';
import '../widget/fuel_fields.dart';
import '../widget/maintenance_fields.dart';
import '../widget/saving_fields.dart';
import '../widget/transaction_form.dart';

/// Bottom-sheet content for adding/editing a transaction. Reads its own scoped
/// TransactionFormProvider (created by TransactionScreen) and owns the
/// context side effects: date picker, closing the sheet, snackbars.
class TransactionFormSheet extends StatelessWidget {
  const TransactionFormSheet({super.key});

  @override
  Widget build(BuildContext context) {
    final form = context.watch<TransactionFormProvider>();

    return Padding(
      padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + MediaQuery.viewInsetsOf(context).bottom),
      child: _content(context, form),
    );
  }

  Widget _content(BuildContext context, TransactionFormProvider form) {
    if (form.isLoadingCategories) {
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 32),
        child: LoadingIndicator(),
      );
    }

    if (form.categories.isEmpty) {
      return ErrorRetry(
        message: form.errorMessage ?? 'No categories found.',
        onRetry: form.loadCategories,
      );
    }

    return TransactionForm(
      formKey: form.formKey,
      title: form.title,
      categoryOptions: form.categoryOptions,
      categoryId: form.categoryId,
      onCategoryChanged: form.setCategoryId,
      categoryValidator: form.validateCategory,
      fuelFields: form.isFuel
          ? FuelFields(
              noVehicles: form.noVehicles,
              showVehiclePicker: form.showVehiclePicker,
              vehicleOptions: form.vehicleOptions,
              vehicleId: form.vehicleId,
              onVehicleChanged: form.setVehicleId,
              vehicleValidator: form.validateVehicle,
              litersController: form.litersController,
              litersValidator: form.validateLiters,
              isFull: form.isFull,
              onIsFullChanged: form.setIsFull,
              showPreviousTripKm: form.showPreviousTripKm,
              previousTripKmLabel: form.previousTripKmLabel,
              previousTripKmController: form.previousTripKmController,
              showTripKm: form.showTripKm,
              tripKmController: form.tripKmController,
              kmValidator: form.validateKm,
              isSubmitting: form.isSubmitting,
            )
          : null,
      maintenanceFields: form.isMaintenance
          ? MaintenanceFields(
              noVehicles: form.noVehicles,
              showVehiclePicker: form.showVehiclePicker,
              vehicleOptions: form.vehicleOptions,
              vehicleId: form.vehicleId,
              onVehicleChanged: form.setVehicleId,
              vehicleValidator: form.validateVehicle,
              odometerController: form.odometerController,
              odometerValidator: form.validateOdometer,
              isSubmitting: form.isSubmitting,
            )
          : null,
      savingFields: form.isSaving
          ? SavingFields(
              isWithdrawal: form.isWithdrawal,
              onIsWithdrawalChanged: form.setIsWithdrawal,
              accountOptions: form.accountOptions,
              accountId: form.accountId,
              onAccountChanged: form.setAccountId,
              noAccounts: form.noAccounts,
              isSubmitting: form.isSubmitting,
            )
          : null,
      descriptionController: form.descriptionController,
      descriptionValidator: form.validateDescription,
      amountController: form.amountController,
      amountValidator: form.validateAmount,
      dateLabel: form.dateLabel,
      onPickDate: () => _pickDate(context, form),
      isSubmitting: form.isSubmitting,
      submitLabel: form.submitLabel,
      onSubmit: () => _submit(context, form),
    );
  }

  Future<void> _pickDate(BuildContext context, TransactionFormProvider form) async {
    final picked = await showDatePicker(
      context: context,
      initialDate: form.date,
      firstDate: DateTime(2000),
      lastDate: DateTime.now().add(const Duration(days: 1)),
    );
    if (picked != null) form.setDate(picked);
  }

  Future<void> _submit(BuildContext context, TransactionFormProvider form) async {
    final saved = await form.handleSubmit();
    if (!context.mounted) return;
    if (saved) {
      Navigator.pop(context);
    } else if (form.errorMessage != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(form.errorMessage!)));
    }
  }
}
