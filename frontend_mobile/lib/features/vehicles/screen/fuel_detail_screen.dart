import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../shared/widget/empty_state.dart';
import '../../../shared/widget/error_retry.dart';
import '../../../shared/widget/loading_indicator.dart';
import '../../../shared/widget/month_filter.dart';
import '../provider/fuel_detail_provider.dart';
import '../widget/fuel_log_tile.dart';
import '../../../shared/widget/stat_grid.dart';

/// A car's fuel stats (with the month filter) and its fills, newest first.
/// For "All cars" only the combined stats are shown.
class FuelDetailScreen extends StatelessWidget {
  const FuelDetailScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final detail = context.watch<FuelDetailProvider>();
    final rows = detail.logRows;
    final serviceRows = detail.serviceRows;

    return Scaffold(
      appBar: AppBar(title: Text(detail.title)),
      body: RefreshIndicator(
        onRefresh: detail.load,
        // Infinite scroll: the provider loads the next page of fills near the bottom.
        child: NotificationListener<ScrollNotification>(
          onNotification: detail.handleScroll,
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              MonthFilter(
                monthLabel: detail.monthLabel,
                toggleLabel: detail.toggleLabel,
                onPrevious: detail.canGoToPreviousMonth ? detail.handlePreviousMonth : null,
                onNext: detail.canGoToNextMonth ? detail.handleNextMonth : null,
                onToggle: detail.handleToggleAllTime,
              ),
              const SizedBox(height: 12),
              if (detail.isLoadingStats && !detail.hasStats)
                const Padding(padding: EdgeInsets.symmetric(vertical: 32), child: LoadingIndicator())
              else if (detail.statsError != null)
                ErrorRetry(message: detail.statsError!, onRetry: detail.loadStats)
              else
                StatGrid(items: detail.statItems),
              if (!detail.isAllCars) ...[
                const SizedBox(height: 24),
                SegmentedButton<CarHistory>(
                  segments: [
                    for (final o in detail.historyOptions) ButtonSegment(value: o.value, label: Text(o.label)),
                  ],
                  selected: {detail.history},
                  onSelectionChanged: (selection) => detail.setHistory(selection.first),
                ),
                const SizedBox(height: 12),
              ],
              if (!detail.isAllCars && detail.history == CarHistory.maintenance) ...[
                if (detail.isLoadingServices && serviceRows.isEmpty)
                  const Padding(padding: EdgeInsets.symmetric(vertical: 24), child: LoadingIndicator()),
                if (detail.servicesError != null && serviceRows.isEmpty)
                  ErrorRetry(message: detail.servicesError!, onRetry: detail.loadServices),
                if (detail.showNoServices)
                  const EmptyState(
                    message: 'No maintenance yet. Add a transaction in the Car Maintenance category and pick this car.',
                  ),
                for (final row in serviceRows) ...[
                  FuelLogTile(
                    key: ValueKey(row.id),
                    title: row.title,
                    subtitle: row.subtitle,
                    amountLabel: row.amountLabel,
                    icon: Icons.build,
                  ),
                  const SizedBox(height: 8),
                ],
                if (detail.hasMoreServices)
                  const Padding(padding: EdgeInsets.symmetric(vertical: 16), child: LoadingIndicator()),
              ],
              if (!detail.isAllCars && detail.history == CarHistory.fills) ...[
                if (detail.isLoadingLogs && rows.isEmpty)
                  const Padding(padding: EdgeInsets.symmetric(vertical: 24), child: LoadingIndicator()),
                if (detail.logsError != null && rows.isEmpty)
                  ErrorRetry(message: detail.logsError!, onRetry: detail.loadLogs),
                if (detail.showNoFills)
                  const EmptyState(message: 'No fills yet. Add a transaction in the Fuel category to log one.'),
                for (final row in rows) ...[
                  FuelLogTile(
                    key: ValueKey(row.id),
                    title: row.title,
                    subtitle: row.subtitle,
                    amountLabel: row.amountLabel,
                    economyLabel: row.economyLabel,
                  ),
                  const SizedBox(height: 8),
                ],
                if (detail.hasMore)
                  const Padding(padding: EdgeInsets.symmetric(vertical: 16), child: LoadingIndicator()),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
