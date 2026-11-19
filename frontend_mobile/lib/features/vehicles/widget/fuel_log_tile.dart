import 'package:flutter/material.dart';

/// One fuel fill: date, liters, price per liter, km, cost and km/L.
class FuelLogTile extends StatelessWidget {
  const FuelLogTile({
    super.key,
    required this.title,
    required this.subtitle,
    required this.amountLabel,
    required this.economyLabel,
  });

  final String title;
  final String subtitle;
  final String amountLabel;

  /// "14.00 km/L" on a fill that ends a full-to-full segment, "" otherwise.
  final String economyLabel;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Card(
      margin: EdgeInsets.zero,
      child: ListTile(
        leading: const Icon(Icons.local_gas_station),
        title: Text(title),
        subtitle: Text(subtitle),
        trailing: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.end,
          children: [
            Text(amountLabel, style: theme.textTheme.titleSmall),
            if (economyLabel.isNotEmpty)
              Text(economyLabel, style: theme.textTheme.bodySmall?.copyWith(color: theme.colorScheme.primary)),
          ],
        ),
      ),
    );
  }
}
