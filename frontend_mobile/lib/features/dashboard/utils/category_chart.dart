import 'dart:math' as math;

import '../../../shared/utils/format.dart';
import '../model/category_breakdown.dart';

/// Slice id of "Other" (categories past the 8th colour).
const otherSliceId = -1;

/// One arc of the donut. Angles are fractions of the full ring (0-1),
/// starting at 12 o'clock and going clockwise.
class DonutSlice {
  const DonutSlice({required this.id, required this.label, required this.colorSlot, required this.start, required this.sweep});

  /// The category id, or [otherSliceId].
  final int id;
  final String label;

  /// Null for "Other" (grey).
  final int? colorSlot;
  final double start;
  final double sweep;
}

/// A list row next to the donut, ready to render.
class BreakdownRow {
  const BreakdownRow({
    required this.sliceId,
    required this.label,
    required this.colorSlot,
    required this.amountLabel,
    required this.shareLabel,
    required this.countLabel,
  });

  /// The slice the row belongs to (its own, or "Other").
  final int sliceId;
  final String label;
  final int? colorSlot;
  final String amountLabel;
  final String shareLabel;
  final String countLabel;
}

int sliceIdOf(CategoryBreakdownItem c) => c.colorSlot == null ? otherSliceId : c.categoryId;

String _share(double share) => '${share == share.roundToDouble() ? share.toInt() : share}%';

/// Every category with a colour slot gets its own slice, largest first; the
/// rest share one grey "Other" slice at the end.
List<DonutSlice> toDonutSlices(CategoryBreakdown data) {
  if (data.total <= 0) return const [];

  final colored = [for (final c in data.categories) if (c.colorSlot != null) c];
  final otherTotal = data.categories.where((c) => c.colorSlot == null).fold<double>(0, (sum, c) => sum + c.total);
  final parts = [
    for (final c in colored) (id: c.categoryId, label: c.categoryName, slot: c.colorSlot, total: c.total),
    if (otherTotal > 0) (id: otherSliceId, label: 'Other', slot: null, total: otherTotal),
  ];

  var start = 0.0;
  return [
    for (final p in parts)
      () {
        final sweep = p.total / data.total;
        final slice = DonutSlice(id: p.id, label: p.label, colorSlot: p.slot, start: start, sweep: sweep);
        start += sweep;
        return slice;
      }(),
  ];
}

List<BreakdownRow> toBreakdownRows(CategoryBreakdown data) => [
      for (final c in data.categories)
        BreakdownRow(
          sliceId: sliceIdOf(c),
          label: c.categoryName,
          colorSlot: c.colorSlot,
          amountLabel: formatCurrency(c.total),
          shareLabel: _share(c.share),
          countLabel: '${c.transactionCount} transaction${c.transactionCount == 1 ? '' : 's'}',
        ),
    ];

/// The slice under a tap at [dx], [dy] from the donut's centre, as a fraction
/// of its radius; null when the tap is in the hole or outside the ring.
int? sliceAt(List<DonutSlice> slices, double dx, double dy) {
  final distance = math.sqrt(dx * dx + dy * dy);
  if (distance < 0.6 || distance > 1.15) return null;
  // 0 at 12 o'clock, growing clockwise.
  final angle = (math.atan2(dx, -dy) / (2 * math.pi) + 1) % 1;
  for (final s in slices) {
    if (angle >= s.start && angle < s.start + s.sweep) return s.id;
  }
  return null;
}
