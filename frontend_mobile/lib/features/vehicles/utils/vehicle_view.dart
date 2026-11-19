import '../../../shared/utils/format.dart';
import '../model/vehicle.dart';

const _dash = '—';

String fuelTypeLabel(String type) => switch (type) {
      'DIESEL' => 'Diesel',
      _ => 'Petrol',
    };

String _plural(int n, String word) => '$n $word${n == 1 ? '' : 's'}';

/// "Petrol · ABC 123 · 33 L tank · 3 fills"
String vehicleSummary(Vehicle v) => [
      fuelTypeLabel(v.fuelType),
      if (v.plate != null) v.plate!,
      if (v.tankCapacityL != null) '${formatNumber(v.tankCapacityL!)} L tank',
      _plural(v.fuelLogCount, 'fill'),
    ].join(' · ');

/// Same order as the backend: active cars first, then by name.
List<Vehicle> sortVehicles(List<Vehicle> vehicles) => [...vehicles]..sort((a, b) {
    if (a.archived != b.archived) return a.archived ? 1 : -1;
    final byName = a.name.toLowerCase().compareTo(b.name.toLowerCase());
    return byName != 0 ? byName : a.id.compareTo(b.id);
  });

/// One stat card, ready to render.
typedef StatItem = ({String title, String value, String hint});

/// Stat cards for one car (pass whether its tank size is known) or all cars.
List<StatItem> fuelStatItems(FuelStats s, {required bool isAllCars, required bool tankKnown}) => [
      (
        title: 'Avg km/L',
        value: s.avgKmPerL == null ? _dash : '${s.kmPerLIsApprox ? '≈ ' : ''}${s.avgKmPerL!.toStringAsFixed(2)}',
        hint: s.kmPerLIsApprox
            ? 'Approx.: needs two full fills'
            : (s.avgKmPerL == null ? 'Needs fills with km' : 'Full-to-full'),
      ),
      (
        title: 'Cost per km',
        value: s.rmPerKm == null ? _dash : 'RM ${s.rmPerKm!.toStringAsFixed(3)}',
        hint: '',
      ),
      (
        title: 'Last RM/L',
        value: s.lastRmPerL == null ? _dash : 'RM ${s.lastRmPerL!.toStringAsFixed(2)}',
        hint: s.avgRmPerL == null ? '' : 'Average RM ${s.avgRmPerL!.toStringAsFixed(2)}',
      ),
      (
        title: 'Fuel spend',
        value: formatCurrency(s.totalCost),
        hint: '${_plural(s.fillCount, 'fill')} · ${formatNumber(s.totalLiters)} L',
      ),
      (title: 'Distance', value: '${formatNumber(s.totalKm)} km', hint: 'From the km on each fill'),
      if (!isAllCars)
        (
          title: 'Full tank',
          value: s.fullTankCost == null ? _dash : formatCurrency(s.fullTankCost!),
          hint: tankKnown ? 'At the last price' : 'Set the tank size',
        ),
    ];

/// One fill row, ready to render.
typedef FuelLogRow = ({int id, String title, String subtitle, String amountLabel, String economyLabel});

FuelLogRow toFuelLogRow(FuelLog f) => (
      id: f.transactionId,
      title: '${formatDate(f.date)} · ${formatNumber(f.liters)} L${f.isFull ? ' · full' : ''}',
      subtitle: [
        'RM ${f.rmPerL.toStringAsFixed(2)}/L',
        if (f.tripKm != null) '${formatNumber(f.tripKm!)} km',
        if (f.description.isNotEmpty) f.description,
      ].join(' · '),
      amountLabel: formatCurrency(f.amount),
      economyLabel: f.kmPerL == null ? '' : '${f.kmPerL!.toStringAsFixed(2)} km/L',
    );
