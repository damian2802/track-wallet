// transaction_screen.dart
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../shared/widget/confirm_dialog.dart';
import '../model/transaction.dart';
import '../provider/transaction_form_provider.dart';
import '../provider/transaction_provider.dart';
import '../widget/transaction_tile.dart';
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
        )..loadCategories(),
        child: const TransactionFormSheet(),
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
      appBar: AppBar(title: const Text('Transactions')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: provider.isLoading ? null : () => _openForm(context),
        icon: const Icon(Icons.add),
        label: const Text('Add'),
      ),
      body: RefreshIndicator(
        onRefresh: provider.load,
        // Infinite scroll: the provider loads the next page near the bottom.
        child: NotificationListener<ScrollNotification>(
          onNotification: provider.handleScroll,
          child: _body(context, provider),
        ),
      ),
    );
  }

  Widget _body(BuildContext context, TransactionProvider provider) {
    if (provider.isLoading && provider.transactions.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }

    if (provider.errorMessage != null && provider.transactions.isEmpty) {
      return ListView(
        children: [
          const SizedBox(height: 160),
          Center(child: Text(provider.errorMessage!)),
          const SizedBox(height: 12),
          Center(
            child: OutlinedButton(
              onPressed: provider.load,
              child: const Text('Try again'),
            ),
          ),
        ],
      );
    }

    if (provider.transactions.isEmpty) {
      return ListView(
        children: const [
          SizedBox(height: 160),
          Center(child: Text('No transactions yet. Add your first one.')),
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
            child: Center(child: CircularProgressIndicator()),
          );
        }

        final row = rows[index];
        final transaction = row.transaction;

        return TransactionTile(
          id: transaction.id,
          title: row.title,
          subtitle: row.subtitle,
          amountLabel: row.amountLabel,
          isIncome: row.isIncome,
          onTap: () => _openForm(context, existing: transaction),
          onConfirmDelete: () => _confirmDelete(context, transaction),
          onDismissed: () => provider.removeTransaction(transaction.id),
        );
      },
    );
  }
}
