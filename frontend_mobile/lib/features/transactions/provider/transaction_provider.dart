// frontend_mobile\lib\features\transactions\provider\transaction_provider.dart
import 'package:flutter/foundation.dart' hide Category;

import '../../../core/network/api_error.dart';
import '../api/transaction_api.dart';
import '../model/category.dart';
import '../model/transaction.dart';

class TransactionProvider extends ChangeNotifier {
  TransactionProvider({TransactionApi? transactionApi})
    : _transactionApi = transactionApi ?? TransactionApi();

  final TransactionApi _transactionApi;

  // Private State
  bool _isLoading = false;
  bool _isSubmitting = false;
  String? _errorMessage;
  List<Transaction> _transactions = [];
  List<Category> _categories = [];
  static const _pageSize = 20;
  TransactionCursor? _cursor;
  bool _isLoadingMore = false;
  bool _isLoadingCategories = false;

  // Getters (Used Outside of this class)
  bool get isLoading => _isLoading;
  bool get isSubmitting => _isSubmitting;
  String? get errorMessage => _errorMessage;
  List<Transaction> get transactions => List.unmodifiable(_transactions);
  List<Category> get categories => List.unmodifiable(_categories);
  bool get hasMore => _cursor != null;
  bool get isLoadingMore => _isLoadingMore;
  bool get isLoadingCategories => _isLoadingCategories;

  Future<void> load() async {
    _isLoading = true;
    _errorMessage = null;
    _cursor = null;
    notifyListeners();
    try {
      final page = await _transactionApi.getTransactions(limit: _pageSize);
      _transactions = page.transactions;
      _cursor = page.nextCursor;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to load transactions.');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> loadMore() async {
    if (_isLoadingMore || _isLoading || !hasMore) return;

    _isLoadingMore = true;
    notifyListeners();
    try {
      final page = await _transactionApi.getTransactions(
        cursor: _cursor,
        limit: _pageSize,
      );
      _transactions = [..._transactions, ...page.transactions];
      _cursor = page.nextCursor;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to load more transactions.');
    } finally {
      _isLoadingMore = false;
      notifyListeners();
    }
  }

  Future<void> loadCategories() async {
    _isLoadingCategories = true;
    notifyListeners();
    try {
      _categories = await _transactionApi.getCategories();
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to load categories.');
    } finally {
      _isLoadingCategories = false;
      notifyListeners();
    }
  }

  Future<bool> add({
    required int categoryId,
    required String description,
    required double amount,
    required DateTime date,
  }) async {
    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();

    try {
      await _transactionApi.addTransaction(
        TransactionPayload(
          categoryId: categoryId,
          description: description,
          amount: amount,
          date: date,
        ),
      );
      await load();
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to add the transaction.');
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  Future<bool> update({
    required int id,
    required int categoryId,
    required String description,
    required double amount,
    required DateTime date,
  }) async {
    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      await _transactionApi.updateTransaction(
        id,
        TransactionPayload(
          categoryId: categoryId,
          description: description,
          amount: amount,
          date: date,
        ),
      );
      await load();
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to update the transaction.');
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  /// Deletes on the server only. The row is removed with [removeTransaction]
  /// once the Dismissible finishes, so it never disappears before the server confirms.
  Future<bool> handleDelete(int id) async {
    _errorMessage = null;
    try {
      await _transactionApi.deleteTransaction(id);
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Unable to delete the transaction.');
      notifyListeners();
      return false;
    }
  }

  void removeTransaction(int id) {
    _transactions = _transactions.where((transaction) => transaction.id != id).toList();
    notifyListeners();
  }

  // Scoped per screen: a request can still finish after the screen pops.
  bool _disposed = false;

  @override
  void dispose() {
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}
