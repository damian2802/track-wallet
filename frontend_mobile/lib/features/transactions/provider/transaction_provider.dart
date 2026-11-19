// frontend_mobile\lib\features\transactions\provider\transaction_provider.dart
import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import '../api/transaction_api.dart';
import '../model/transaction.dart';
import '../utils/transaction_view.dart';

class TransactionProvider extends ChangeNotifier {
  TransactionProvider({TransactionApi? transactionApi})
    : _transactionApi = transactionApi ?? TransactionApi();

  final TransactionApi _transactionApi;

  // Private State
  bool _isLoading = false;
  String? _errorMessage;
  List<Transaction> _transactions = [];
  static const _pageSize = 20;
  TransactionCursor? _cursor;
  bool _isLoadingMore = false;

  // Getters (Used Outside of this class)
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  List<Transaction> get transactions => List.unmodifiable(_transactions);
  List<TransactionView> get rows => [for (final t in _transactions) toTransactionView(t)];
  bool get hasMore => _cursor != null;
  bool get isLoadingMore => _isLoadingMore;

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

  /// Wired to the screen's NotificationListener: loads the next page near the bottom.
  bool handleScroll(ScrollNotification notification) {
    if (notification.metrics.extentAfter < 200) loadMore();
    return false;
  }

  /// Adds a newly created transaction at its sorted position.
  void insertTransaction(Transaction created) => _place(created);

  /// Swaps in an edited transaction, re-placing it if its date changed.
  void replaceTransaction(Transaction updated) => _place(updated);

  // Same order as the backend: transaction_date DESC, id DESC. If the row
  // sorts after the last loaded one while more pages exist, it's left out:
  // paging will load it later.
  void _place(Transaction saved) {
    final rest = _transactions.where((t) => t.id != saved.id).toList();
    final index = rest.indexWhere((t) => _comesBefore(saved, t));
    _transactions = index == -1
        ? (hasMore ? rest : [...rest, saved])
        : [...rest.sublist(0, index), saved, ...rest.sublist(index)];
    notifyListeners();
  }

  bool _comesBefore(Transaction a, Transaction b) {
    final byDate = a.date.compareTo(b.date);
    return byDate != 0 ? byDate > 0 : a.id > b.id;
  }

  /// The backend saved [tripKm] onto this (previous) fill along with a new fill.
  void setFuelTripKm(int id, double tripKm) {
    _transactions = [
      for (final t in _transactions)
        t.id == id && t.fuel != null ? t.copyWithFuel(t.fuel!.copyWithTripKm(tripKm)) : t,
    ];
    notifyListeners();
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
