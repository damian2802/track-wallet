import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import '../../../shared/utils/format.dart';
import '../api/vehicle_api.dart';
import '../model/vehicle.dart';
import '../utils/vehicle_view.dart';

/// State for the add/edit car sheet, with archive and delete for an existing
/// car. Saves go back to the list through [onSaved] / [onDeleted].
class VehicleFormProvider extends ChangeNotifier {
  VehicleFormProvider({
    this.existing,
    required this.onSaved,
    required this.onDeleted,
    VehicleApi? api,
  }) : _api = api ?? VehicleApi() {
    nameController.text = existing?.name ?? '';
    plateController.text = existing?.plate ?? '';
    tankController.text = existing?.tankCapacityL == null ? '' : formatNumber(existing!.tankCapacityL!);
    _fuelType = existing?.fuelType ?? 'PETROL';
  }

  final Vehicle? existing;
  final void Function(Vehicle) onSaved;
  final void Function(int) onDeleted;
  final VehicleApi _api;

  final formKey = GlobalKey<FormState>();
  final nameController = TextEditingController();
  final plateController = TextEditingController();
  final tankController = TextEditingController();

  late String _fuelType;
  bool _isSubmitting = false;
  String? _errorMessage;

  String get fuelType => _fuelType;
  bool get isSubmitting => _isSubmitting;
  String? get errorMessage => _errorMessage;

  bool get isEditing => existing != null;
  String get title => isEditing ? 'Edit car' : 'Add car';
  String get submitLabel => isEditing ? 'Save changes' : 'Add car';
  List<({String value, String label})> get fuelTypeOptions =>
      [for (final type in fuelTypes) (value: type, label: fuelTypeLabel(type))];

  String get archiveLabel => existing?.archived == true ? 'Unarchive' : 'Archive';
  String get archiveHint => existing?.archived == true
      ? 'Archived cars are hidden from the fuel form.'
      : 'Archive a car you no longer use: it is hidden from the fuel form, its fills stay.';
  bool get canDelete => isEditing && existing!.fuelLogCount == 0 && existing!.maintenanceCount == 0;
  String get deleteHint {
    final fills = existing?.fuelLogCount ?? 0;
    final services = existing?.maintenanceCount ?? 0;
    final history = [
      if (fills > 0) '$fills fill${fills == 1 ? '' : 's'}',
      if (services > 0) '$services maintenance',
    ].join(' and ');
    return history.isEmpty ? '' : 'This car has $history, so it can only be archived.';
  }

  void setFuelType(String? value) {
    _fuelType = value ?? 'PETROL';
    notifyListeners();
  }

  String? validateName(String? value) {
    final name = value?.trim() ?? '';
    if (name.isEmpty) return 'Enter a name';
    if (name.length > vehicleNameMaxLength) return 'At most $vehicleNameMaxLength characters';
    return null;
  }

  String? validatePlate(String? value) =>
      (value?.trim().length ?? 0) > vehiclePlateMaxLength ? 'At most $vehiclePlateMaxLength characters' : null;

  String? validateTank(String? value) {
    final text = value?.trim() ?? '';
    if (text.isEmpty) return null;
    final tank = double.tryParse(text);
    return tank == null || tank < tankCapacityMinL || tank > tankCapacityMaxL
        ? 'Enter ${formatNumber(tankCapacityMinL)} to ${formatNumber(tankCapacityMaxL)} L'
        : null;
  }

  /// Returns true when saved; on failure the message is in [errorMessage].
  Future<bool> handleSubmit() async {
    if (!formKey.currentState!.validate()) return false;

    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final plate = plateController.text.trim();
      final tank = tankController.text.trim();
      final payload = VehiclePayload(
        name: nameController.text.trim(),
        plate: plate.isEmpty ? null : plate,
        fuelType: _fuelType,
        tankCapacityL: tank.isEmpty ? null : double.parse(tank),
      );
      onSaved(isEditing
          ? await _api.updateVehicle(existing!.id, payload.toJson())
          : await _api.addVehicle(payload));
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to save the car.');
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  Future<bool> handleToggleArchive() async {
    if (!isEditing) return false;

    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      onSaved(await _api.updateVehicle(existing!.id, {'archived': !existing!.archived}));
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to update the car.');
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  Future<bool> handleDelete() async {
    if (!isEditing) return false;

    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      onDeleted(await _api.deleteVehicle(existing!.id));
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to delete the car.');
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  bool _disposed = false;

  @override
  void dispose() {
    nameController.dispose();
    plateController.dispose();
    tankController.dispose();
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}
