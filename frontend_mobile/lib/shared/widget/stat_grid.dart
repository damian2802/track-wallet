import 'package:flutter/material.dart';

import 'stat_card.dart';

/// One stat card, ready to render.
typedef StatItem = ({String title, String value, String hint});

/// Two-column grid of stat cards.
class StatGrid extends StatelessWidget {
  const StatGrid({super.key, required this.items});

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
