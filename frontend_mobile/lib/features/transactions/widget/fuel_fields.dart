import 'package:flutter/material.dart';

/// Car / Liters / Filled to full / Km fields, shown under the category when
/// the Fuel category is picked. Pure UI: values and validators come in as params.
class FuelFields extends StatelessWidget {
  const FuelFields({
    super.key,
    required this.noVehicles,
    required this.showVehiclePicker,
    required this.vehicleOptions,
    required this.vehicleId,
    required this.onVehicleChanged,
    required this.vehicleValidator,
    required this.litersController,
    required this.litersValidator,
    required this.isFull,
    required this.onIsFullChanged,
    required this.showPreviousTripKm,
    required this.previousTripKmLabel,
    required this.previousTripKmController,
    required this.showTripKm,
    required this.tripKmController,
    required this.kmValidator,
    required this.isSubmitting,
  });

  final bool noVehicles;
  final bool showVehiclePicker;
  final List<({int id, String label})> vehicleOptions;
  final int? vehicleId;
  final ValueChanged<int?> onVehicleChanged;
  final FormFieldValidator<int> vehicleValidator;
  final TextEditingController litersController;
  final FormFieldValidator<String> litersValidator;
  final bool isFull;
  final ValueChanged<bool?> onIsFullChanged;
  final bool showPreviousTripKm;
  final String previousTripKmLabel;
  final TextEditingController previousTripKmController;
  final bool showTripKm;
  final TextEditingController tripKmController;
  final FormFieldValidator<String> kmValidator;
  final bool isSubmitting;

  @override
  Widget build(BuildContext context) {
    if (noVehicles) {
      return Text(
        'No cars yet. Add one on the Vehicles screen to log fuel fills.',
        style: TextStyle(color: Theme.of(context).colorScheme.error),
      );
    }

    const numberKeyboard = TextInputType.numberWithOptions(decimal: true);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (showVehiclePicker) ...[
          DropdownButtonFormField<int>(
            initialValue: vehicleId,
            decoration: const InputDecoration(labelText: 'Car'),
            items: [
              for (final option in vehicleOptions)
                DropdownMenuItem<int>(value: option.id, child: Text(option.label)),
            ],
            onChanged: isSubmitting ? null : onVehicleChanged,
            validator: vehicleValidator,
          ),
          const SizedBox(height: 16),
        ],
        Row(
          children: [
            Expanded(
              child: TextFormField(
                controller: litersController,
                enabled: !isSubmitting,
                keyboardType: numberKeyboard,
                decoration: const InputDecoration(labelText: 'Liters', suffixText: 'L'),
                validator: litersValidator,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: CheckboxListTile(
                value: isFull,
                onChanged: isSubmitting ? null : onIsFullChanged,
                title: const Text('Filled to full'),
                controlAffinity: ListTileControlAffinity.leading,
                contentPadding: EdgeInsets.zero,
              ),
            ),
          ],
        ),
        if (showPreviousTripKm) ...[
          const SizedBox(height: 16),
          TextFormField(
            controller: previousTripKmController,
            enabled: !isSubmitting,
            keyboardType: numberKeyboard,
            decoration: InputDecoration(
              labelText: previousTripKmLabel,
              helperText: 'Trip meter reading since your last fill (optional)',
              suffixText: 'km',
            ),
            validator: kmValidator,
          ),
        ],
        if (showTripKm) ...[
          const SizedBox(height: 16),
          TextFormField(
            controller: tripKmController,
            enabled: !isSubmitting,
            keyboardType: numberKeyboard,
            decoration: const InputDecoration(
              labelText: 'Km on this fill',
              helperText: 'Usually added at the next fill',
              suffixText: 'km',
            ),
            validator: kmValidator,
          ),
        ],
      ],
    );
  }
}
