// frontend_mobile\lib\features\transactions\provider\transaction_provider.dart
import 'dart:async';

import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import '../api/transaction_api.dart';
import '../../categories/model/category.dart';
import '../../saving_accounts/model/saving_account.dart';
import '../../vehicles/model/vehicle.dart';
import '../model/transaction.dart';
import '../model/transaction_filters.dart';
import '../utils/transaction_filter_view.dart';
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
  TransactionFilters _filters = TransactionFilters.none;
  TransactionSummary? _summary;
  Timer? _searchTimer;
  int _searchFieldVersion = 0;
  int _requestId = 0;
  // Names for the filter chips.
  List<Category> _categories = [];
  List<SavingAccount> _accounts = [];
  List<Vehicle> _vehicles = [];

  // Getters (Used Outside of this class)
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  List<Transaction> get transactions => List.unmodifiable(_transactions);
  List<TransactionView> get rows => [for (final t in _transactions) toTransactionView(t)];
  bool get hasMore => _cursor != null;
  bool get isLoadingMore => _isLoadingMore;
  TransactionFilters get filters => _filters;
  bool get isFiltered => !_filters.isEmpty;

  /// Changes when a chip or "Clear all" empties the search, so the search box resets.
  int get searchFieldVersion => _searchFieldVersion;
  String get summaryLabel => _summary == null ? '' : transactionSummaryLabel(_summary!);
  String get emptyLabel => isFiltered ? 'No transactions match these filters.' : 'No transactions yet. Add your first one.';
  List<Category> get categories => List.unmodifiable(_categories);
  List<SavingAccount> get accounts => List.unmodifiable(_accounts);
  List<Vehicle> get vehicles => List.unmodifiable(_vehicles);
  List<FilterChipView> get chips => filterChips(_filters, categories: _categories, accounts: _accounts, vehicles: _vehicles);

  /// Categories, accounts and cars for the filter sheet and the chip names.
  Future<void> loadLookups() async {
    try {
      final results = await Future.wait([
        _transactionApi.getCategories(),
        _transactionApi.getSavingAccounts(),
        _transactionApi.getVehicles(),
      ]);
      _categories = results[0] as List<Category>;
      _accounts = results[1] as List<SavingAccount>;
      _vehicles = results[2] as List<Vehicle>;
      notifyListeners();
    } catch (_) {
      // Only names on chips depend on this; the list itself still works.
    }
  }

  /// Typing in the search box: waits a moment, then reloads.
  void handleSearchChanged(String text) {
    _searchTimer?.cancel();
    _searchTimer = Timer(const Duration(milliseconds: 300), () {
      _filters = _filters.copyWith(query: text);
      load();
    });
  }

  /// From the filter sheet.
  Future<void> applyFilters(TransactionFilters filters) {
    _filters = filters;
    return load();
  }

  Future<void> handleRemoveChip(FilterChipView chip) {
    if (chip.clearsSearch) _searchFieldVersion++;
    _filters = chip.without;
    return load();
  }

  Future<void> handleClearFilters() {
    _searchTimer?.cancel();
    if (_filters.query.isNotEmpty) _searchFieldVersion++;
    _filters = TransactionFilters.none;
    return load();
  }

  /// The first page for the current filters (also on pull-to-refresh). A
  /// slower answer for older filters is dropped.
  Future<void> load() async {
    final id = ++_requestId;
    _isLoading = true;
    _errorMessage = null;
    _cursor = null;
    notifyListeners();
    try {
      final page = await _transactionApi.getTransactions(limit: _pageSize, filters: _filters.toQuery(DateTime.now()));
      if (id != _requestId) return;
      _transactions = page.transactions;
      _cursor = page.nextCursor;
      _summary = page.summary;
    } catch (error) {
      if (id == _requestId) _errorMessage = messageFromError(error, fallback: 'Unable to load transactions.');
    } finally {
      if (id == _requestId) {
        _isLoading = false;
        notifyListeners();
      }
    }
  }

  Future<void> loadMore() async {
    if (_isLoadingMore || _isLoading || !hasMore) return;

    final id = _requestId;
    _isLoadingMore = true;
    notifyListeners();
    try {
      final page = await _transactionApi.getTransactions(
        cursor: _cursor,
        limit: _pageSize,
        filters: _filters.toQuery(DateTime.now()),
      );
      if (id != _requestId) return;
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
    final before = _transactions.where((t) => t.id == saved.id).firstOrNull;
    final rest = _transactions.where((t) => t.id != saved.id).toList();
    final matches = _filters.matches(saved, DateTime.now());
    if (_summary != null) {
      final withoutOld = before == null ? _summary! : _summary!.adjust(before, -1);
      _summary = matches ? withoutOld.adjust(saved, 1) : withoutOld;
    }
    // A saved transaction that no longer matches the filters drops out.
    if (!matches) {
      _transactions = rest;
      notifyListeners();
      return;
    }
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
    final removed = _transactions.where((t) => t.id == id).firstOrNull;
    if (removed != null && _summary != null) _summary = _summary!.adjust(removed, -1);
    _transactions = _transactions.where((transaction) => transaction.id != id).toList();
    notifyListeners();
  }

  // Scoped per screen: a request can still finish after the screen pops.
  bool _disposed = false;

  @override
  void dispose() {
    _searchTimer?.cancel();
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}
