import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import '../../../shared/utils/format.dart';
import '../api/transaction_api.dart';
import '../../categories/model/category.dart';
import '../../categories/utils/category_view.dart';
import '../model/transaction.dart';

/// State for the add/edit transaction sheet. Created when the sheet opens and
/// disposed when it closes. The saved row is handed back to the list provider
/// through [onCreated] / [onUpdated], so the list never refetches.
class TransactionFormProvider extends ChangeNotifier {
  TransactionFormProvider({
    this.existing,
    required this.onCreated,
    required this.onUpdated,
    TransactionApi? api,
  }) : _api = api ?? TransactionApi() {
    descriptionController.text = existing?.description ?? '';
    amountController.text = existing?.amount.toStringAsFixed(2) ?? '';
    _date = existing?.date ?? DateTime.now();
    _categoryId = existing?.categoryId;
  }

  final Transaction? existing;
  final void Function(Transaction) onCreated;
  final void Function(Transaction) onUpdated;
  final TransactionApi _api;

  final formKey = GlobalKey<FormState>();
  final descriptionController = TextEditingController();
  final amountController = TextEditingController();

  List<Category> _categories = [];
  bool _isLoadingCategories = false;
  bool _isSubmitting = false;
  String? _errorMessage;
  late DateTime _date;
  int? _categoryId;

  List<Category> get categories => List.unmodifiable(_categories);
  bool get isLoadingCategories => _isLoadingCategories;
  bool get isSubmitting => _isSubmitting;
  String? get errorMessage => _errorMessage;
  DateTime get date => _date;
  int? get categoryId => _categoryId;

  bool get isEditing => existing != null;
  String get title => isEditing ? 'Edit transaction' : 'Add transaction';
  String get submitLabel => isEditing ? 'Save changes' : 'Save transaction';
  String get dateLabel => formatDate(_date);

  /// Dropdown entries grouped by type. An entry with a null id is a group
  /// heading (Income / Expense / Saving), shown but not selectable.
  List<({int? id, String label})> get categoryOptions => [
        for (final type in categoryTypes)
          if (_categories.any((c) => c.type == type)) ...[
            (id: null, label: categoryTypeLabel(type)),
            for (final c in _categories)
              if (c.type == type) (id: c.id, label: c.name),
          ],
      ];

  Future<void> loadCategories() async {
    _isLoadingCategories = true;
    _errorMessage = null;
    notifyListeners();
    try {
      _categories = await _api.getCategories();
      // Keep the prefilled category only if it still exists, else pick the first.
      if (!_categories.any((c) => c.id == _categoryId)) {
        _categoryId = _categories.isNotEmpty ? _categories.first.id : null;
      }
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to load categories.');
    } finally {
      _isLoadingCategories = false;
      notifyListeners();
    }
  }

  void setCategoryId(int? id) {
    _categoryId = id;
    notifyListeners();
  }

  void setDate(DateTime date) {
    _date = date;
    notifyListeners();
  }

  String? validateCategory(int? value) => value == null ? 'Choose a category' : null;

  String? validateDescription(String? value) =>
      value == null || value.trim().isEmpty ? 'Enter a description' : null;

  String? validateAmount(String? value) {
    final amount = double.tryParse(value?.trim() ?? '');
    return amount == null || amount <= 0 ? 'Enter an amount above 0' : null;
  }

  /// Returns true when saved; on failure the message is in [errorMessage].
  Future<bool> handleSubmit() async {
    if (!formKey.currentState!.validate() || _categoryId == null) return false;

    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final payload = TransactionPayload(
        categoryId: _categoryId!,
        description: descriptionController.text.trim(),
        amount: double.parse(amountController.text.trim()),
        date: _date,
      );
      if (isEditing) {
        onUpdated(await _api.updateTransaction(existing!.id, payload));
      } else {
        onCreated(await _api.addTransaction(payload));
      }
      return true;
    } catch (error) {
      _errorMessage = messageFromError(
        error,
        fallback: isEditing ? 'Unable to update the transaction.' : 'Unable to add the transaction.',
      );
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  bool _disposed = false;

  @override
  void dispose() {
    descriptionController.dispose();
    amountController.dispose();
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}
