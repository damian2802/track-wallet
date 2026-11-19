import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../shared/widget/empty_state.dart';
import '../../../shared/widget/error_retry.dart';
import '../../../shared/widget/loading_indicator.dart';
import '../model/vehicle.dart';
import '../provider/fuel_detail_provider.dart';
import '../provider/vehicle_form_provider.dart';
import '../provider/vehicle_provider.dart';
import '../widget/vehicle_tile.dart';
import 'fuel_detail_screen.dart';
import 'vehicle_form_sheet.dart';

class VehicleScreen extends StatelessWidget {
  const VehicleScreen({super.key});

  // Opens the add/edit sheet with its own scoped form provider. A save hands
  // the returned car to the list provider, so the list never refetches.
  void _openForm(BuildContext context, {Vehicle? existing}) {
    final list = context.read<VehicleProvider>();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (_) => ChangeNotifierProvider(
        create: (_) => VehicleFormProvider(
          existing: existing,
          onSaved: list.placeVehicle,
          onDeleted: list.removeVehicle,
        ),
        child: const VehicleFormSheet(),
      ),
    );
  }

  // Stats and fills of one car, or the combined stats when vehicle is null.
  void _openDetail(BuildContext context, Vehicle? vehicle) {
    Navigator.push(
      context,
      MaterialPageRoute<void>(
        builder: (_) => ChangeNotifierProvider(
          create: (_) => FuelDetailProvider(vehicle: vehicle)..load(),
          child: const FuelDetailScreen(),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final list = context.watch<VehicleProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text('Vehicles')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: list.isLoading ? null : () => _openForm(context),
        icon: const Icon(Icons.add),
        label: const Text('Add car'),
      ),
      body: RefreshIndicator(
        onRefresh: list.load,
        child: _body(context, list),
      ),
    );
  }

  Widget _body(BuildContext context, VehicleProvider list) {
    if (list.isLoading && list.vehicles.isEmpty) {
      return const LoadingIndicator();
    }

    // ListViews keep pull-to-refresh working on the error/empty states.
    if (list.errorMessage != null && list.vehicles.isEmpty) {
      return ListView(
        children: [
          const SizedBox(height: 160),
          ErrorRetry(message: list.errorMessage!, onRetry: list.load),
        ],
      );
    }

    if (list.vehicles.isEmpty) {
      return ListView(
        children: const [
          SizedBox(height: 160),
          EmptyState(
            message: 'No cars yet. Add your car, then pick the Fuel category when you add a '
                'transaction to log a fill.',
          ),
        ],
      );
    }

    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
      children: [
        if (list.showAllCars)
          VehicleTile(
            name: 'All cars',
            summary: 'Combined fuel stats',
            isArchived: false,
            icon: Icons.garage,
            onTap: () => _openDetail(context, null),
          ),
        for (final row in list.rows)
          VehicleTile(
            name: row.vehicle.name,
            summary: row.summary,
            isArchived: row.vehicle.archived,
            onTap: () => _openDetail(context, row.vehicle),
            onEdit: () => _openForm(context, existing: row.vehicle),
          ),
      ],
    );
  }
}
