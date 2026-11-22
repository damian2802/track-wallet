import 'package:flutter/material.dart';

/// Car and odometer fields, shown under the category when the Car Maintenance
/// category is picked. Pure UI: values and validators come in as params.
class MaintenanceFields extends StatelessWidget {
  const MaintenanceFields({
    super.key,
    required this.noVehicles,
    required this.showVehiclePicker,
    required this.vehicleOptions,
    required this.vehicleId,
    required this.onVehicleChanged,
    required this.vehicleValidator,
    required this.odometerController,
    required this.odometerValidator,
    required this.isSubmitting,
  });

  final bool noVehicles;
  final bool showVehiclePicker;
  final List<({int id, String label})> vehicleOptions;
  final int? vehicleId;
  final ValueChanged<int?> onVehicleChanged;
  final FormFieldValidator<int> vehicleValidator;
  final TextEditingController odometerController;
  final FormFieldValidator<String> odometerValidator;
  final bool isSubmitting;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    if (noVehicles) {
      return Text(
        'No cars yet. Add your car on the Vehicles screen to link maintenance to it.',
        style: theme.textTheme.bodySmall,
      );
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (showVehiclePicker) ...[
          DropdownButtonFormField<int>(
            initialValue: vehicleId,
            decoration: const InputDecoration(labelText: 'Car'),
            items: [for (final o in vehicleOptions) DropdownMenuItem<int>(value: o.id, child: Text(o.label))],
            onChanged: isSubmitting ? null : onVehicleChanged,
            validator: vehicleValidator,
          ),
          const SizedBox(height: 16),
        ],
        TextFormField(
          controller: odometerController,
          enabled: !isSubmitting,
          keyboardType: const TextInputType.numberWithOptions(decimal: true),
          decoration: const InputDecoration(labelText: 'Odometer (optional)', suffixText: 'km'),
          validator: odometerValidator,
        ),
      ],
    );
  }
}
