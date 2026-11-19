// frontend_mobile\lib\features\vehicles\provider\vehicle_provider.dart
import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import '../api/vehicle_api.dart';
import '../model/vehicle.dart';
import '../utils/vehicle_view.dart';

/// The user's cars for the Vehicles screen. Small by nature, so not paginated.
class VehicleProvider extends ChangeNotifier {
  VehicleProvider({VehicleApi? api}) : _api = api ?? VehicleApi();

  final VehicleApi _api;

  bool _isLoading = false;
  String? _errorMessage;
  List<Vehicle> _vehicles = [];

  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  List<Vehicle> get vehicles => List.unmodifiable(_vehicles);

  /// The "All cars" entry only makes sense with more than one car.
  bool get showAllCars => _vehicles.length > 1;

  List<({Vehicle vehicle, String summary})> get rows =>
      [for (final v in _vehicles) (vehicle: v, summary: vehicleSummary(v))];

  Future<void> load() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();
    try {
      _vehicles = await _api.getVehicles();
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to load your cars.');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// A car was added or edited: put it at its sorted position.
  void placeVehicle(Vehicle saved) {
    _vehicles = sortVehicles([..._vehicles.where((v) => v.id != saved.id), saved]);
    notifyListeners();
  }

  void removeVehicle(int id) {
    _vehicles = _vehicles.where((v) => v.id != id).toList();
    notifyListeners();
  }

  // Scoped per screen: a request can still finish after the screen pops.
  bool _disposed = false;

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}
