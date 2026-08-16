// frontend_mobile\lib\features\transactions\widget\add_transaction_dialog.dart
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../model/category.dart';
import '../model/transaction.dart';
import '../provider/transaction_provider.dart';

class AddTransactionDialog extends StatefulWidget {
  const AddTransactionDialog({
    super.key,
    required this.categories,
    this.transaction,
  });

  final List<Category> categories;
  final Transaction? transaction;

  @override
  State<AddTransactionDialog> createState() => _AddTransactionDialogState();
}

class _AddTransactionDialogState extends State<AddTransactionDialog> {
  final _formKey = GlobalKey<FormState>();
  final _descriptionController = TextEditingController();
  final _amountController = TextEditingController();
  late DateTime _date;
  int? _categoryId;

  bool get _isEditing => widget.transaction != null;

  @override
  void initState() {
    super.initState();
    final existing = widget.transaction;

    if (existing != null) {
      _descriptionController.text = existing.description;
      _amountController.text = existing.amount.toStringAsFixed(2);
      _date = existing.date;
      // Only keep the prefilled category if it's still in the list.
      final hasCategory =
          widget.categories.any((c) => c.id == existing.categoryId);
      _categoryId = hasCategory
          ? existing.categoryId
          : (widget.categories.isNotEmpty ? widget.categories.first.id : null);
    } else {
      _date = DateTime.now();
      if (widget.categories.isNotEmpty) {
        _categoryId = widget.categories.first.id;
      }
    }
  }

  @override
  void dispose() {
    _descriptionController.dispose();
    _amountController.dispose();
    super.dispose();
  }

  Future<void> _selectDate() async {
    final selected = await showDatePicker(
      context: context,
      initialDate: _date,
      firstDate: DateTime(2000),
      lastDate: DateTime.now().add(const Duration(days: 1)),
    );
    if (selected != null) setState(() => _date = selected);
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate() || _categoryId == null) return;

    final provider = context.read<TransactionProvider>();
    final description = _descriptionController.text.trim();
    final amount = double.parse(_amountController.text.trim());

    final success = _isEditing
        ? await provider.update(
            id: widget.transaction!.id,
            categoryId: _categoryId!,
            description: description,
            amount: amount,
            date: _date,
          )
        : await provider.add(
            categoryId: _categoryId!,
            description: description,
            amount: amount,
            date: _date,
          );

    if (!mounted) return;
    if (success) {
      Navigator.pop(context);
      return;
    }

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          provider.errorMessage ??
              (_isEditing
                  ? 'Unable to update transaction.'
                  : 'Unable to add transaction.'),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isSubmitting = context.watch<TransactionProvider>().isSubmitting;
    final dateLabel = '${_date.day.toString().padLeft(2, '0')}/'
        '${_date.month.toString().padLeft(2, '0')}/${_date.year}';

    return Padding(
      padding: EdgeInsets.fromLTRB(
        24,
        24,
        24,
        24 + MediaQuery.viewInsetsOf(context).bottom,
      ),
      child: Form(
        key: _formKey,
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                _isEditing ? 'Edit transaction' : 'Add transaction',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 20),
              DropdownButtonFormField<int>(
                value: _categoryId,
                decoration: const InputDecoration(
                  labelText: 'Category',
                  border: OutlineInputBorder(),
                ),
                items: widget.categories
                    .map(
                      (category) => DropdownMenuItem(
                        value: category.id,
                        child: Text('${category.name} (${category.type})'),
                      ),
                    )
                    .toList(),
                onChanged: isSubmitting
                    ? null
                    : (value) => setState(() => _categoryId = value),
                validator: (value) => value == null ? 'Choose a category' : null,
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _descriptionController,
                enabled: !isSubmitting,
                decoration: const InputDecoration(
                  labelText: 'Description',
                  border: OutlineInputBorder(),
                ),
                validator: (value) => value == null || value.trim().isEmpty
                    ? 'Enter a description'
                    : null,
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _amountController,
                enabled: !isSubmitting,
                keyboardType:
                    const TextInputType.numberWithOptions(decimal: true),
                decoration: const InputDecoration(
                  labelText: 'Amount',
                  prefixText: 'RM ',
                  border: OutlineInputBorder(),
                ),
                validator: (value) {
                  final amount = double.tryParse(value ?? '');
                  return amount == null || amount <= 0
                      ? 'Enter an amount above 0'
                      : null;
                },
              ),
              const SizedBox(height: 12),
              OutlinedButton.icon(
                onPressed: isSubmitting ? null : _selectDate,
                icon: const Icon(Icons.calendar_today),
                label: Text('Date: $dateLabel'),
              ),
              const SizedBox(height: 16),
              FilledButton(
                onPressed: isSubmitting ? null : _save,
                child: Padding(
                  padding: const EdgeInsets.symmetric(vertical: 12),
                  child: isSubmitting
                      ? const SizedBox(
                          height: 20,
                          width: 20,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : Text(_isEditing
                          ? 'Save changes'
                          : 'Save transaction'),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}