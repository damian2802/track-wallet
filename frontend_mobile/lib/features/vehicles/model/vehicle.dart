// frontend_mobile\lib\features\vehicles\model\vehicle.dart
import '../../transactions/model/transaction.dart';

/// Allowed `fuel_type` values, mirroring FUEL_TYPES in shared-types.
const fuelTypes = ['PETROL', 'DIESEL'];

/// Limits mirroring shared-types.
const vehicleNameMaxLength = 50;
const vehiclePlateMaxLength = 15;
const tankCapacityMinL = 1.0;
const tankCapacityMaxL = 200.0;
const tripKmMax = 5000.0;

double? _numOrNull(Object? value) => value == null ? null : double.parse(value.toString());

/// The newest fill of a car (LastFill in shared-types).
class LastFill {
  const LastFill({required this.transactionId, required this.date, required this.liters, required this.tripKm});

  final int transactionId;
  final DateTime date;
  final double liters;
  final double? tripKm;

  factory LastFill.fromJson(Map<String, dynamic> json) => LastFill(
        transactionId: int.parse(json['transaction_id'].toString()),
        date: DateTime.parse(json['transaction_date'] as String),
        liters: double.parse(json['liters'].toString()),
        tripKm: _numOrNull(json['trip_km']),
      );
}

/// A row from GET /api/vehicles (Vehicle in shared-types).
class Vehicle {
  const Vehicle({
    required this.id,
    required this.name,
    required this.plate,
    required this.fuelType,
    required this.tankCapacityL,
    required this.archived,
    required this.fuelLogCount,
    required this.lastFill,
    this.maintenanceCount = 0,
  });

  final int id;
  final String name;
  final String? plate;
  final String fuelType;
  final double? tankCapacityL;
  final bool archived;
  final int fuelLogCount;

  /// Car Maintenance transactions linked to the car.
  final int maintenanceCount;
  final LastFill? lastFill;

  factory Vehicle.fromJson(Map<String, dynamic> json) {
    final lastFill = json['last_fill'];
    return Vehicle(
      id: int.parse(json['id'].toString()),
      name: json['name'] as String,
      plate: json['plate'] as String?,
      fuelType: json['fuel_type'] as String,
      tankCapacityL: _numOrNull(json['tank_capacity_l']),
      archived: json['archived'] as bool? ?? false,
      fuelLogCount: (json['fuel_log_count'] as num?)?.toInt() ?? 0,
      maintenanceCount: (json['maintenance_count'] as num?)?.toInt() ?? 0,
      lastFill: lastFill == null ? null : LastFill.fromJson(lastFill as Map<String, dynamic>),
    );
  }
}

/// Body for POST /api/vehicles and PUT /api/vehicles/:id (AddVehicleDto).
class VehiclePayload {
  const VehiclePayload({required this.name, required this.plate, required this.fuelType, required this.tankCapacityL});

  final String name;
  final String? plate;
  final String fuelType;
  final double? tankCapacityL;

  Map<String, dynamic> toJson() => {
        'name': name,
        'plate': plate,
        'fuel_type': fuelType,
        'tank_capacity_l': tankCapacityL,
      };
}

/// GET /api/vehicles/:id/fuel-stats and /api/vehicles/fuel-stats (FuelStats).
class FuelStats {
  const FuelStats({
    required this.fillCount,
    required this.totalLiters,
    required this.totalCost,
    required this.totalKm,
    required this.avgKmPerL,
    required this.kmPerLIsApprox,
    required this.rmPerKm,
    required this.avgRmPerL,
    required this.lastRmPerL,
    required this.fullTankCost,
    this.maintenanceCount = 0,
    this.maintenanceCost = 0,
    this.lastMaintenanceDate,
    this.lastMaintenanceKm,
    this.totalRmPerKm,
  });

  final int fillCount;
  final double totalLiters;
  final double totalCost;
  final double totalKm;
  final double? avgKmPerL;
  final bool kmPerLIsApprox;
  final double? rmPerKm;
  final double? avgRmPerL;
  final double? lastRmPerL;
  final double? fullTankCost;

  /// Car Maintenance in the period and what it cost.
  final int maintenanceCount;
  final double maintenanceCost;

  /// The latest maintenance in the period (YYYY-MM-DD) and its odometer km if typed in.
  final String? lastMaintenanceDate;
  final double? lastMaintenanceKm;

  /// (fuel + maintenance) / km over the period.
  final double? totalRmPerKm;

  factory FuelStats.fromJson(Map<String, dynamic> json) => FuelStats(
        fillCount: (json['fill_count'] as num).toInt(),
        totalLiters: (json['total_liters'] as num).toDouble(),
        totalCost: (json['total_cost'] as num).toDouble(),
        totalKm: (json['total_km'] as num).toDouble(),
        avgKmPerL: _numOrNull(json['avg_km_per_l']),
        kmPerLIsApprox: json['km_per_l_is_approx'] as bool? ?? false,
        rmPerKm: _numOrNull(json['rm_per_km']),
        avgRmPerL: _numOrNull(json['avg_rm_per_l']),
        lastRmPerL: _numOrNull(json['last_rm_per_l']),
        fullTankCost: _numOrNull(json['full_tank_cost']),
        maintenanceCount: (json['maintenance_count'] as num?)?.toInt() ?? 0,
        maintenanceCost: (json['maintenance_cost'] as num?)?.toDouble() ?? 0,
        lastMaintenanceDate: json['last_maintenance_date'] as String?,
        lastMaintenanceKm: _numOrNull(json['last_maintenance_km']),
        totalRmPerKm: _numOrNull(json['total_rm_per_km']),
      );
}

/// A fill from GET /api/vehicles/:id/fuel-logs (FuelLog in shared-types).
class FuelLog {
  const FuelLog({
    required this.transactionId,
    required this.date,
    required this.description,
    required this.amount,
    required this.liters,
    required this.isFull,
    required this.tripKm,
    required this.rmPerL,
    required this.kmPerL,
    required this.rmPerKm,
  });

  final int transactionId;
  final DateTime date;
  final String description;
  final double amount;
  final double liters;
  final bool isFull;
  final double? tripKm;
  final double rmPerL;
  final double? kmPerL;
  final double? rmPerKm;

  factory FuelLog.fromJson(Map<String, dynamic> json) => FuelLog(
        transactionId: int.parse(json['transaction_id'].toString()),
        date: DateTime.parse(json['transaction_date'] as String),
        description: json['description'] as String? ?? '',
        amount: double.parse(json['amount'].toString()),
        liters: double.parse(json['liters'].toString()),
        isFull: json['is_full'] as bool? ?? false,
        tripKm: _numOrNull(json['trip_km']),
        rmPerL: (json['rm_per_l'] as num).toDouble(),
        kmPerL: _numOrNull(json['km_per_l']),
        rmPerKm: _numOrNull(json['rm_per_km']),
      );
}

/// GetFuelLogsResponse: same cursor as the transactions list.
class FuelLogPage {
  const FuelLogPage({required this.logs, required this.nextCursor});
  final List<FuelLog> logs;
  final TransactionCursor? nextCursor;

  factory FuelLogPage.fromJson(Map<String, dynamic> json) {
    final rows = json['rows'] as List<dynamic>? ?? [];
    final cursorJson = json['nextCursor'] as Map<String, dynamic>?;
    return FuelLogPage(
      logs: rows.map((row) => FuelLog.fromJson(row as Map<String, dynamic>)).toList(),
      nextCursor: cursorJson == null ? null : TransactionCursor.fromJson(cursorJson),
    );
  }
}

/// A maintenance from GET /api/vehicles/:id/maintenance-logs (MaintenanceLog in shared-types).
class MaintenanceLog {
  const MaintenanceLog({
    required this.transactionId,
    required this.date,
    required this.description,
    required this.amount,
    required this.odometerKm,
  });

  final int transactionId;
  final DateTime date;
  final String description;
  final double amount;
  final double? odometerKm;

  factory MaintenanceLog.fromJson(Map<String, dynamic> json) => MaintenanceLog(
        transactionId: int.parse(json['transaction_id'].toString()),
        date: DateTime.parse(json['transaction_date'] as String),
        description: json['description'] as String? ?? '',
        amount: double.parse(json['amount'].toString()),
        odometerKm: _numOrNull(json['odometer_km']),
      );
}

/// GetMaintenanceLogsResponse: same cursor as the transactions list.
class MaintenanceLogPage {
  const MaintenanceLogPage({required this.logs, required this.nextCursor});
  final List<MaintenanceLog> logs;
  final TransactionCursor? nextCursor;

  factory MaintenanceLogPage.fromJson(Map<String, dynamic> json) {
    final rows = json['rows'] as List<dynamic>? ?? [];
    final cursorJson = json['nextCursor'] as Map<String, dynamic>?;
    return MaintenanceLogPage(
      logs: rows.map((row) => MaintenanceLog.fromJson(row as Map<String, dynamic>)).toList(),
      nextCursor: cursorJson == null ? null : TransactionCursor.fromJson(cursorJson),
    );
  }
}
