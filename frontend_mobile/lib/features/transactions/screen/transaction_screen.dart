// transaction_screen.dart
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../shared/widget/confirm_dialog.dart';
import '../model/transaction.dart';
import '../provider/transaction_provider.dart';
import '../widget/add_transaction_dialog.dart';

class TransactionScreen extends StatefulWidget {
  const TransactionScreen({super.key});

  @override
  State<TransactionScreen> createState() => _TransactionScreenState();
}

class _TransactionScreenState extends State<TransactionScreen> {
  late final ScrollController _scrollController;

  @override
  void initState() {
    super.initState();
    _scrollController = ScrollController()..addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (_scrollController.position.pixels >=
        _scrollController.position.maxScrollExtent - 200) {
      context.read<TransactionProvider>().loadMore();
    }
  }

  Future<void> _showTransactionModal({Transaction? existing}) async {
    final provider = context.read<TransactionProvider>();

    await provider.loadCategories();
    if (!mounted) return;

    final categories = provider.categories;
    if (categories.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(provider.errorMessage ?? 'Unable to load categories.'),
        ),
      );
      return;
    }

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (_) => ChangeNotifierProvider.value(
        value: provider,
        child: AddTransactionDialog(
          categories: categories,
          transaction: existing,
        ),
      ),
    );
  }

  // Asks, then deletes on the server. Returning true lets the Dismissible
  // finish, and onDismissed removes the row locally.
  Future<bool> _confirmDelete(Transaction transaction) async {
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
    if (!deleted && mounted) {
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
        onPressed: provider.isLoading ? null : () => _showTransactionModal(),
        icon: const Icon(Icons.add),
        label: const Text('Add'),
      ),
      body: RefreshIndicator(onRefresh: provider.load, child: _body(provider)),
    );
  }

  Widget _body(TransactionProvider provider) {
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

    return ListView.separated(
      controller: _scrollController,
      padding: const EdgeInsets.all(16),
      itemCount: provider.transactions.length + (provider.hasMore ? 1 : 0),
      separatorBuilder: (_, _) => const SizedBox(height: 8),
      itemBuilder: (context, index) {
        if (index >= provider.transactions.length) {
          return const Padding(
            padding: EdgeInsets.symmetric(vertical: 16),
            child: Center(child: CircularProgressIndicator()),
          );
        }

        final transaction = provider.transactions[index];
        final amountPrefix = transaction.isIncome ? '+' : '-';
        final amountColor = transaction.isIncome ? Colors.green : Colors.red;

        return Dismissible(
          key: ValueKey(transaction.id),
          direction: DismissDirection.endToStart,
          confirmDismiss: (_) => _confirmDelete(transaction),
          onDismissed: (_) =>
              context.read<TransactionProvider>().removeTransaction(transaction.id),
          background: Container(
            alignment: Alignment.centerRight,
            padding: const EdgeInsets.only(right: 20),
            color: Colors.red,
            child: const Icon(Icons.delete, color: Colors.white),
          ),
          child: Card(
            child: ListTile(
              onTap: () => _showTransactionModal(existing: transaction),
              leading: CircleAvatar(
                child: Icon(
                  transaction.isIncome
                      ? Icons.arrow_downward
                      : Icons.arrow_upward,
                ),
              ),
              title: Text(transaction.description),
              subtitle: Text(
                '${transaction.categoryName ?? 'Uncategorised'} • '
                '${transaction.date.day.toString().padLeft(2, '0')}/'
                '${transaction.date.month.toString().padLeft(2, '0')}/${transaction.date.year}',
              ),
              trailing: Text(
                '$amountPrefix RM ${transaction.amount.toStringAsFixed(2)}',
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  color: amountColor,
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}
