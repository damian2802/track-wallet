import 'package:flutter/material.dart';

/// A car in the Vehicles list. Tap opens its stats; the edit button opens the form.
class VehicleTile extends StatelessWidget {
  const VehicleTile({
    super.key,
    required this.name,
    required this.summary,
    required this.isArchived,
    required this.onTap,
    this.onEdit,
    this.icon = Icons.directions_car,
  });

  final String name;
  final String summary;
  final bool isArchived;
  final VoidCallback onTap;

  /// Null hides the edit button (e.g. the "All cars" entry).
  final VoidCallback? onEdit;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: ListTile(
        onTap: onTap,
        leading: Icon(icon),
        title: Row(
          children: [
            Flexible(child: Text(name)),
            if (isArchived) ...[
              const SizedBox(width: 8),
              const Chip(label: Text('Archived'), visualDensity: VisualDensity.compact),
            ],
          ],
        ),
        subtitle: Text(summary),
        trailing: onEdit == null
            ? const Icon(Icons.chevron_right)
            : IconButton(tooltip: 'Edit', icon: const Icon(Icons.edit), onPressed: onEdit),
      ),
    );
  }
}
