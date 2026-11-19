import 'package:flutter/material.dart';

import '../../../shared/widget/stat_card.dart';
import '../utils/vehicle_view.dart';

/// Two-column grid of fuel stat cards.
class FuelStatsGrid extends StatelessWidget {
  const FuelStatsGrid({super.key, required this.items});

  final List<StatItem> items;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, constraints) {
        const gap = 8.0;
        final width = (constraints.maxWidth - gap) / 2;
        return Wrap(
          spacing: gap,
          runSpacing: gap,
          children: [
            for (final item in items)
              SizedBox(
                width: width,
                child: StatCard(title: item.title, value: item.value, hint: item.hint),
              ),
          ],
        );
      },
    );
  }
}
