// frontend_mobile\lib\features\transactions\screen\transaction_screen.dart
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../model/transaction.dart';
import '../provider/transaction_provider.dart';
import '../widget/add_transaction_dialog.dart';

class TransactionScreen extends StatefulWidget {
  const TransactionScreen({super.key});

  @override
  State<TransactionScreen> createState() => _TransactionScreenState();
}

class _TransactionScreenState extends State<TransactionScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<TransactionProvider>().load();
    });
  }

  void _showAddTransactionModal() {
    final categories = context.read<TransactionProvider>().categories;
    if (categories.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Categories are still loading.')),
      );
      return;
    }

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (_) => ChangeNotifierProvider.value(
        value: context.read<TransactionProvider>(),
        child: AddTransactionDialog(categories: categories),
      ),
    );
  }

  Future<bool> _confirmDelete(Transaction transaction) async {
    return await showDialog<bool>(
          context: context,
          builder: (context) => AlertDialog(
            title: const Text('Delete transaction?'),
            content: Text('Delete "${transaction.description}" permanently?'),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context, false),
                child: const Text('Cancel'),
              ),
              FilledButton(
                onPressed: () => Navigator.pop(context, true),
                child: const Text('Delete'),
              ),
            ],
          ),
        ) ??
        false;
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<TransactionProvider>();

    return Scaffold(
      appBar: AppBar(title: const Text('Transactions')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: provider.isLoading ? null : _showAddTransactionModal,
        icon: const Icon(Icons.add),
        label: const Text('Add'),
      ),
      body: RefreshIndicator(
        onRefresh: provider.load,
        child: _body(provider),
      ),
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
      padding: const EdgeInsets.all(16),
      itemCount: provider.transactions.length,
      separatorBuilder: (_, _) => const SizedBox(height: 8),
      itemBuilder: (context, index) {
        final transaction = provider.transactions[index];
        final amountPrefix = transaction.isIncome ? '+' : '-';
        final amountColor = transaction.isIncome ? Colors.green : Colors.red;

        return Dismissible(
          key: ValueKey(transaction.id),
          direction: DismissDirection.endToStart,
          confirmDismiss: (_) => _confirmDelete(transaction),
          onDismissed: (_) => context.read<TransactionProvider>().delete(transaction.id),
          background: Container(
            alignment: Alignment.centerRight,
            padding: const EdgeInsets.only(right: 20),
            color: Colors.red,
            child: const Icon(Icons.delete, color: Colors.white),
          ),
          child: Card(
            child: ListTile(
              leading: CircleAvatar(
                child: Icon(transaction.isIncome ? Icons.arrow_downward : Icons.arrow_upward),
              ),
              title: Text(transaction.description),
              subtitle: Text(
                '${transaction.categoryName ?? 'Uncategorised'} • '
                '${transaction.date.day.toString().padLeft(2, '0')}/'
                '${transaction.date.month.toString().padLeft(2, '0')}/${transaction.date.year}',
              ),
              trailing: Text(
                '$amountPrefix RM ${transaction.amount.toStringAsFixed(2)}',
                style: TextStyle(fontWeight: FontWeight.bold, color: amountColor),
              ),
            ),
          ),
        );
      },
    );
  }
}
