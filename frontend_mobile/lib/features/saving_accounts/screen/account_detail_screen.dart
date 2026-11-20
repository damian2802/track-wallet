import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../shared/widget/confirm_dialog.dart';
import '../../../shared/widget/empty_state.dart';
import '../../../shared/widget/error_retry.dart';
import '../../../shared/widget/loading_indicator.dart';
import '../../../shared/widget/stat_grid.dart';
import '../provider/account_detail_provider.dart';
import '../provider/valuation_form_provider.dart';
import '../widget/account_transaction_tile.dart';
import '../widget/valuation_tile.dart';
import 'valuation_form_sheet.dart';

/// One account: what was put in, what it's worth, the values typed in and
/// its deposits/withdrawals.
class AccountDetailScreen extends StatelessWidget {
  const AccountDetailScreen({super.key});

  void _openValuationForm(BuildContext context) {
    final detail = context.read<AccountDetailProvider>();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (_) => ChangeNotifierProvider(
        create: (_) => ValuationFormProvider(account: detail.account, onSaved: detail.insertValuation),
        child: const ValuationFormSheet(),
      ),
    );
  }

  Future<void> _confirmDeleteValuation(BuildContext context, int valuationId, String label) async {
    final detail = context.read<AccountDetailProvider>();
    final confirmed = await showDialog<bool>(
          context: context,
          builder: (dialogContext) => ConfirmDialog(
            title: 'Delete value?',
            message: 'Delete the value $label?',
            confirmLabel: 'Delete',
            onConfirm: () => Navigator.pop(dialogContext, true),
            onCancel: () => Navigator.pop(dialogContext, false),
          ),
        ) ??
        false;
    if (!confirmed) return;
    final deleted = await detail.handleDeleteValuation(valuationId);
    if (!deleted && context.mounted && detail.valuationsError != null) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(detail.valuationsError!)));
    }
  }

  @override
  Widget build(BuildContext context) {
    final detail = context.watch<AccountDetailProvider>();
    final theme = Theme.of(context);
    final valuations = detail.valuationRows;
    final transactions = detail.transactionRows;

    return Scaffold(
      appBar: AppBar(title: Text(detail.title)),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openValuationForm(context),
        icon: const Icon(Icons.edit_note),
        label: const Text('Update value'),
      ),
      body: RefreshIndicator(
        onRefresh: detail.load,
        // Infinite scroll: the provider loads more transactions near the bottom.
        child: NotificationListener<ScrollNotification>(
          onNotification: detail.handleScroll,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(16, 16, 16, 96),
            children: [
              StatGrid(items: detail.statItems),
              const SizedBox(height: 24),
              Text('Values', style: theme.textTheme.titleMedium),
              const SizedBox(height: 8),
              if (detail.isLoadingValuations && valuations.isEmpty)
                const Padding(padding: EdgeInsets.symmetric(vertical: 24), child: LoadingIndicator()),
              if (detail.valuationsError != null && valuations.isEmpty)
                ErrorRetry(message: detail.valuationsError!, onRetry: detail.loadValuations),
              if (detail.showNoValuations)
                const EmptyState(message: 'No values yet. Tap "Update value" with what the account is worth now.'),
              for (final row in valuations) ...[
                ValuationTile(
                  key: ValueKey('valuation-${row.id}'),
                  dateLabel: row.dateLabel,
                  valueLabel: row.valueLabel,
                  isDeleting: detail.isDeleting,
                  onDelete: () => _confirmDeleteValuation(context, row.id, '${row.valueLabel} (${row.dateLabel})'),
                ),
                const SizedBox(height: 8),
              ],
              if (detail.hasMoreValuations)
                TextButton(
                  onPressed: detail.isLoadingMoreValuations ? null : detail.loadMoreValuations,
                  child: const Text('Show more values'),
                ),
              const SizedBox(height: 16),
              Text('Deposits & withdrawals', style: theme.textTheme.titleMedium),
              const SizedBox(height: 8),
              if (detail.isLoadingTransactions && transactions.isEmpty)
                const Padding(padding: EdgeInsets.symmetric(vertical: 24), child: LoadingIndicator()),
              if (detail.transactionsError != null && transactions.isEmpty)
                ErrorRetry(message: detail.transactionsError!, onRetry: detail.loadTransactions),
              if (detail.showNoTransactions)
                const EmptyState(message: 'Nothing yet. Add a transaction in a Saving category and pick this account.'),
              for (final row in transactions) ...[
                AccountTransactionTile(
                  key: ValueKey('transaction-${row.id}'),
                  title: row.title,
                  subtitle: row.subtitle,
                  amountLabel: row.amountLabel,
                  isWithdrawal: row.isWithdrawal,
                ),
                const SizedBox(height: 8),
              ],
              if (detail.hasMoreTransactions)
                const Padding(padding: EdgeInsets.symmetric(vertical: 16), child: LoadingIndicator()),
            ],
          ),
        ),
      ),
    );
  }
}
