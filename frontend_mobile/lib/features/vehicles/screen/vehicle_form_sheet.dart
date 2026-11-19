import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../model/vehicle.dart';
import '../provider/vehicle_form_provider.dart';
import '../widget/vehicle_form.dart';

/// Bottom-sheet content for adding/editing a car. Reads its own scoped
/// VehicleFormProvider (created by VehicleScreen) and owns closing the sheet
/// and showing errors.
class VehicleFormSheet extends StatelessWidget {
  const VehicleFormSheet({super.key});

  @override
  Widget build(BuildContext context) {
    final form = context.watch<VehicleFormProvider>();

    return Padding(
      padding: EdgeInsets.fromLTRB(24, 24, 24, 24 + MediaQuery.viewInsetsOf(context).bottom),
      child: VehicleForm(
        formKey: form.formKey,
        title: form.title,
        nameController: form.nameController,
        nameMaxLength: vehicleNameMaxLength,
        nameValidator: form.validateName,
        plateController: form.plateController,
        plateMaxLength: vehiclePlateMaxLength,
        plateValidator: form.validatePlate,
        fuelTypeOptions: form.fuelTypeOptions,
        fuelType: form.fuelType,
        onFuelTypeChanged: form.setFuelType,
        tankController: form.tankController,
        tankValidator: form.validateTank,
        isEditing: form.isEditing,
        archiveLabel: form.archiveLabel,
        archiveHint: form.archiveHint,
        canDelete: form.canDelete,
        deleteHint: form.deleteHint,
        onToggleArchive: () => _close(context, form, form.handleToggleArchive()),
        onDelete: () => _close(context, form, form.handleDelete()),
        isSubmitting: form.isSubmitting,
        submitLabel: form.submitLabel,
        onSubmit: () => _close(context, form, form.handleSubmit()),
      ),
    );
  }

  // Closes the sheet when the action worked, otherwise shows the error.
  Future<void> _close(BuildContext context, VehicleFormProvider form, Future<bool> action) async {
    final done = await action;
    if (!context.mounted) return;
    if (done) {
      Navigator.pop(context);
    } else if (form.errorMessage != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(form.errorMessage!)));
    }
  }
}
