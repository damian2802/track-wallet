import 'package:flutter_test/flutter_test.dart';
import 'package:track_wallet_mobile/features/transactions/model/transaction.dart';
import 'package:track_wallet_mobile/features/transactions/utils/transaction_view.dart';
import 'package:track_wallet_mobile/features/vehicles/model/vehicle.dart';
import 'package:track_wallet_mobile/features/vehicles/utils/vehicle_view.dart';
import 'package:track_wallet_mobile/shared/utils/format.dart';

Map<String, dynamic> _vehicleJson({bool archived = false, String name = 'Axia'}) => {
      'id': '3',
      'name': name,
      'plate': 'ABC 1',
      'fuel_type': 'PETROL',
      'tank_capacity_l': '33.0',
      'archived': archived,
      'fuel_log_count': 2,
      'last_fill': {
        'transaction_id': '17',
        'transaction_date': '2026-06-27T00:00:00.000Z',
        'liters': '25.125',
        'trip_km': null,
      },
    };

void main() {
  group('Vehicle.fromJson', () {
    test('parses the NUMERIC strings and the last fill', () {
      final v = Vehicle.fromJson(_vehicleJson());

      expect(v.id, 3);
      expect(v.tankCapacityL, 33.0);
      expect(v.fuelLogCount, 2);
      expect(v.lastFill!.transactionId, 17);
      expect(v.lastFill!.liters, 25.125);
      expect(v.lastFill!.tripKm, isNull);
    });

    test('summary line lists fuel, plate, tank and fills', () {
      expect(vehicleSummary(Vehicle.fromJson(_vehicleJson())), 'Petrol · ABC 1 · 33 L tank · 2 fills');
    });

    test('sorts active cars first, then by name in any case', () {
      final sorted = sortVehicles([
        Vehicle.fromJson(_vehicleJson(name: 'zebra')),
        Vehicle.fromJson(_vehicleJson(name: 'Aardvark', archived: true)),
        Vehicle.fromJson(_vehicleJson(name: 'Mazda')),
      ]);

      expect(sorted.map((v) => v.name), ['Mazda', 'zebra', 'Aardvark']);
    });
  });

  group('fuel on transactions', () {
    test('parses fuel and shows it in the subtitle', () {
      final t = Transaction.fromJson({
        'transaction_id': '20',
        'category_id': '8',
        'description': 'Petrol',
        'amount': '41.75',
        'transaction_date': '2026-11-09T00:00:00.000Z',
        'category_name': 'Fuel',
        'category_type': 'EXPENSE',
        'fuel': {'vehicle_id': '3', 'vehicle_name': 'Axia', 'liters': '25.501', 'is_full': true, 'trip_km': '330.0'},
      });

      expect(t.fuel!.liters, 25.501);
      expect(toTransactionView(t).subtitle, endsWith('\nAxia · 25.501 L · full · 330 km'));
    });

    test('a non-fuel transaction has no fuel line', () {
      final t = Transaction.fromJson({
        'transaction_id': '1',
        'category_id': '2',
        'description': 'Lunch',
        'amount': '12.50',
        'transaction_date': '2026-11-09T00:00:00.000Z',
        'category_name': 'Food & Drinks',
        'category_type': 'EXPENSE',
        'fuel': null,
      });

      expect(t.fuel, isNull);
      expect(toTransactionView(t).subtitle, isNot(contains('\n')));
    });

    test('payload sends trip_km only on edit, and previous_trip_km when set', () {
      const add = FuelPayload(vehicleId: 3, liters: 25.5, isFull: true, previousTripKm: 330);
      const edit = FuelPayload(vehicleId: 3, liters: 25.5, isFull: false, sendTripKm: true);

      expect(add.toJson(), {'vehicle_id': 3, 'liters': 25.5, 'is_full': true, 'previous_trip_km': 330});
      expect(edit.toJson(), {'vehicle_id': 3, 'liters': 25.5, 'is_full': false, 'trip_km': null});
    });
  });

  group('formatting', () {
    test('formatNumber drops trailing zeros', () {
      expect(formatNumber(25.5), '25.5');
      expect(formatNumber(330), '330');
      expect(formatNumber(25.501), '25.501');
      expect(formatNumber(100), '100');
    });

    test('stat items mark an approximate km/L and hide full tank for all cars', () {
      final stats = FuelStats.fromJson({
        'fill_count': 2,
        'total_liters': 40,
        'total_cost': 80,
        'total_km': 300,
        'avg_km_per_l': 10,
        'km_per_l_is_approx': true,
        'rm_per_km': 0.2,
        'avg_rm_per_l': 2,
        'last_rm_per_l': 2,
        'full_tank_cost': null,
      });

      final single = fuelStatItems(stats, isAllCars: false, tankKnown: false);
      final all = fuelStatItems(stats, isAllCars: true, tankKnown: false);

      expect(single.first.value, '≈ 10.00');
      expect(single.last.title, 'Full tank');
      expect(single.last.hint, 'Set the tank size');
      expect(all.map((i) => i.title), isNot(contains('Full tank')));
    });
  });
}
