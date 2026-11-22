import 'package:flutter_test/flutter_test.dart';
import 'package:track_wallet_mobile/features/transactions/model/transaction.dart';
import 'package:track_wallet_mobile/features/transactions/model/transaction_filters.dart';
import 'package:track_wallet_mobile/features/transactions/utils/transaction_view.dart';
import 'package:track_wallet_mobile/features/vehicles/model/vehicle.dart';
import 'package:track_wallet_mobile/features/vehicles/provider/vehicle_form_provider.dart';
import 'package:track_wallet_mobile/features/vehicles/utils/vehicle_view.dart';

Map<String, dynamic> maintenanceTx({String? km = '45210.5', int car = 2}) => {
      'transaction_id': '7',
      'category_id': '8',
      'description': 'Service',
      'amount': '250.00',
      'transaction_date': '2026-11-09T00:00:00.000Z',
      'category_name': 'Car Maintenance',
      'category_type': 'EXPENSE',
      'fuel': null,
      'maintenance': {'vehicle_id': '$car', 'vehicle_name': 'Myvi', 'odometer_km': km},
      'saving': null,
      'recurring_id': null,
    };

Map<String, dynamic> vehicleJson({int fills = 0, int services = 0}) => {
      'id': '2',
      'name': 'Myvi',
      'plate': null,
      'fuel_type': 'PETROL',
      'tank_capacity_l': null,
      'archived': false,
      'fuel_log_count': fills,
      'maintenance_count': services,
      'last_fill': null,
    };

void main() {
  test('a maintenance transaction parses and shows its car and km', () {
    final t = Transaction.fromJson(maintenanceTx());

    expect(t.maintenance!.vehicleId, 2);
    expect(t.maintenance!.odometerKm, 45210.5);
    expect(toTransactionView(t).subtitle, contains('Myvi · 45210.5 km'));
    expect(maintenanceLabel(Transaction.fromJson(maintenanceTx(km: null)).maintenance!), 'Myvi');
  });

  test('the payload sends the car and the odometer (null clears it)', () {
    final payload = TransactionPayload(
      categoryId: 8,
      description: 'Service',
      amount: 250,
      date: DateTime(2026, 11, 9),
      maintenance: const MaintenancePayload(vehicleId: 2, odometerKm: null),
    );

    expect(payload.toJson()['maintenance'], {'vehicle_id': 2, 'odometer_km': null});
  });

  test('the car filter matches maintenance as well as fuel', () {
    final t = Transaction.fromJson(maintenanceTx());

    expect(const TransactionFilters(vehicleId: 2).matches(t, DateTime(2026, 11, 22)), isTrue);
    expect(const TransactionFilters(vehicleId: 1).matches(t, DateTime(2026, 11, 22)), isFalse);
  });

  test('cars count maintenance, and the stats show its cost and cost per km', () {
    final car = Vehicle.fromJson(vehicleJson(fills: 3, services: 1));
    final stats = FuelStats.fromJson({
      'fill_count': 1,
      'total_liters': 50,
      'total_cost': 100,
      'total_km': 500,
      'avg_km_per_l': null,
      'km_per_l_is_approx': false,
      'rm_per_km': null,
      'avg_rm_per_l': null,
      'last_rm_per_l': null,
      'full_tank_cost': null,
      'maintenance_count': 2,
      'maintenance_cost': 200,
      'last_maintenance_date': '2026-11-20',
      'last_maintenance_km': 45000,
      'total_rm_per_km': 0.6,
    });

    expect(car.maintenanceCount, 1);
    expect(vehicleSummary(car), endsWith('3 fills · 1 maintenance'));
    final items = fuelStatItems(stats, isAllCars: false, tankKnown: false);
    final maintenance = items.firstWhere((i) => i.title == 'Maintenance');
    expect(maintenance.value, 'RM 200.00');
    expect(maintenance.hint, '2 times · last 20/11/2026 · 45000 km');
    expect(items.firstWhere((i) => i.title == 'All costs per km').value, 'RM 0.600');
  });

  test('maintenance history rows', () {
    final row = toMaintenanceLogRow(MaintenanceLog.fromJson({
      'transaction_id': '7',
      'transaction_date': '2026-11-09T00:00:00.000Z',
      'description': 'Tyres',
      'amount': '400.00',
      'odometer_km': null,
    }));

    expect([row.title, row.subtitle, row.amountLabel], ['Tyres', '09/11/2026', 'RM 400.00']);
  });

  test('a car with maintenance can only be archived', () {
    final form = VehicleFormProvider(
      existing: Vehicle.fromJson(vehicleJson(fills: 2, services: 1)),
      onSaved: (_) {},
      onDeleted: (_) {},
    );

    expect(form.canDelete, isFalse);
    expect(form.deleteHint, 'This car has 2 fills and 1 maintenance, so it can only be archived.');
    form.dispose();
  });
}
