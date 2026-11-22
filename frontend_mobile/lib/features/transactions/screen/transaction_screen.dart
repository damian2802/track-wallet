// transaction_screen.dart
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../shared/widget/confirm_dialog.dart';
import '../../../shared/widget/empty_state.dart';
import '../../../shared/widget/error_retry.dart';
import '../../../shared/widget/loading_indicator.dart';
import '../model/transaction.dart';
import '../provider/transaction_filter_form_provider.dart';
import '../provider/transaction_form_provider.dart';
import '../provider/transaction_provider.dart';
import '../widget/filter_chips_bar.dart';
import '../widget/transaction_tile.dart';
import 'transaction_filter_sheet.dart';
import 'transaction_form_sheet.dart';

class TransactionScreen extends StatelessWidget {
  const TransactionScreen({super.key});

  // Opens the add/edit sheet with its own scoped form provider. A save hands
  // the returned row to the list provider, so the list never refetches.
  void _openForm(BuildContext context, {Transaction? existing}) {
    final list = context.read<TransactionProvider>();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (_) => ChangeNotifierProvider(
        create: (_) => TransactionFormProvider(
          existing: existing,
          onCreated: list.insertTransaction,
          onUpdated: list.replaceTransaction,
          onPreviousTripKm: list.setFuelTripKm,
        )..loadCategories(),
        child: const TransactionFormSheet(),
      ),
    );
  }

  // Opens the filter sheet with a draft of the current filters; Apply reloads the list.
  void _openFilters(BuildContext context) {
    final list = context.read<TransactionProvider>();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (_) => ChangeNotifierProvider(
        create: (_) => TransactionFilterFormProvider(
          current: list.filters,
          categories: list.categories,
          accounts: list.accounts,
          vehicles: list.vehicles,
          onApply: list.applyFilters,
        ),
        child: const TransactionFilterSheet(),
      ),
    );
  }

  // Asks, then deletes on the server. Returning true lets the Dismissible
  // finish, and onDismissed removes the row locally.
  Future<bool> _confirmDelete(BuildContext context, Transaction transaction) async {
    final list = context.read<TransactionProvider>();
    final confirmed = await showDialog<bool>(
          context: context,
          builder: (dialogContext) => ConfirmDialog(
            title: 'Delete transaction?',
            message: 'Delete "${transaction.description}" permanently?',
            confirmLabel: 'Delete',
            onConfirm: () => Navigator.pop(dialogContext, true),
            onCancel: () => Navigator.pop(dialogContext, false),
          ),
        ) ??
        false;
    if (!confirmed) return false;

    final deleted = await list.handleDelete(transaction.id);
    if (!deleted && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(list.errorMessage!)),
      );
    }
    return deleted;
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<TransactionProvider>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Transactions'),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(60),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 0, 4, 8),
            child: Row(
              children: [
                Expanded(
                  child: TextFormField(
                    // A new key resets the box when a chip or Clear all empties the search.
                    key: ValueKey(provider.searchFieldVersion),
                    initialValue: provider.filters.query,
                    onChanged: provider.handleSearchChanged,
                    textInputAction: TextInputAction.search,
                    decoration: const InputDecoration(
                      hintText: 'Search, e.g. Grab',
                      prefixIcon: Icon(Icons.search),
                      isDense: true,
                    ),
                  ),
                ),
                IconButton(
                  tooltip: 'Filters',
                  onPressed: () => _openFilters(context),
                  icon: Badge(
                    isLabelVisible: provider.chips.isNotEmpty,
                    label: Text('${provider.chips.length}'),
                    child: const Icon(Icons.filter_list),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: provider.isLoading ? null : () => _openForm(context),
        icon: const Icon(Icons.add),
        label: const Text('Add'),
      ),
      body: RefreshIndicator(
        onRefresh: provider.load,
        // Infinite scroll: the provider loads the next page near the bottom.
        child: Column(
          children: [
            if (provider.chips.isNotEmpty || provider.summaryLabel.isNotEmpty)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                child: FilterChipsBar(
                  chips: [for (final c in provider.chips) (key: c.key, label: c.label)],
                  summaryLabel: provider.summaryLabel,
                  onRemove: (key) => provider.handleRemoveChip(provider.chips.firstWhere((c) => c.key == key)),
                  onClearAll: provider.handleClearFilters,
                ),
              ),
            Expanded(
              child: NotificationListener<ScrollNotification>(
                onNotification: provider.handleScroll,
                child: _body(context, provider),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _body(BuildContext context, TransactionProvider provider) {
    if (provider.isLoading && provider.transactions.isEmpty) {
      return const LoadingIndicator();
    }

    // ListViews below keep pull-to-refresh working on the error/empty states.
    if (provider.errorMessage != null && provider.transactions.isEmpty) {
      return ListView(
        children: [
          const SizedBox(height: 160),
          ErrorRetry(message: provider.errorMessage!, onRetry: provider.load),
        ],
      );
    }

    if (provider.transactions.isEmpty) {
      return ListView(
        children: [
          const SizedBox(height: 160),
          EmptyState(message: provider.emptyLabel),
        ],
      );
    }

    final rows = provider.rows;
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: rows.length + (provider.hasMore ? 1 : 0),
      separatorBuilder: (_, _) => const SizedBox(height: 8),
      itemBuilder: (context, index) {
        if (index >= rows.length) {
          return const Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: LoadingIndicator(),
          );
        }

        final row = rows[index];
        final transaction = row.transaction;

        return TransactionTile(
          id: transaction.id,
          title: row.title,
          subtitle: row.subtitle,
          amountLabel: row.amountLabel,
          kind: row.kind,
          isRecurring: row.isRecurring,
          onTap: () => _openForm(context, existing: transaction),
          onConfirmDelete: () => _confirmDelete(context, transaction),
          onDismissed: () => provider.removeTransaction(transaction.id),
        );
      },
    );
  }
}
