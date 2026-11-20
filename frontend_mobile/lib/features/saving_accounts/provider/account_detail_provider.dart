// frontend_mobile\lib\features\saving_accounts\provider\account_detail_provider.dart
import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import '../../../shared/widget/stat_grid.dart';
import '../../transactions/model/transaction.dart';
import '../api/saving_account_api.dart';
import '../model/saving_account.dart';
import '../utils/account_view.dart';

/// One account: its numbers, the values typed in (paginated, "Show more") and
/// its deposits/withdrawals (infinite scroll). A value change returns the
/// account's new numbers, which also go back to the list through [onAccountChanged].
class AccountDetailProvider extends ChangeNotifier {
  AccountDetailProvider({
    required this._account,
    required this.onAccountChanged,
    SavingAccountApi? api,
  }) : _api = api ?? SavingAccountApi();

  final void Function(SavingAccount) onAccountChanged;
  final SavingAccountApi _api;

  static const _pageSize = 20;

  SavingAccount _account;

  List<AccountValuation> _valuations = [];
  ValuationCursor? _valuationCursor;
  bool _isLoadingValuations = false;
  bool _isLoadingMoreValuations = false;
  bool _isDeleting = false;
  String? _valuationsError;

  List<Transaction> _transactions = [];
  TransactionCursor? _transactionCursor;
  bool _isLoadingTransactions = false;
  bool _isLoadingMoreTransactions = false;
  String? _transactionsError;

  SavingAccount get account => _account;
  String get title => _account.name;
  List<StatItem> get statItems => accountStatItems(_account);

  bool get isLoadingValuations => _isLoadingValuations;
  bool get isLoadingMoreValuations => _isLoadingMoreValuations;
  bool get isDeleting => _isDeleting;
  String? get valuationsError => _valuationsError;
  bool get hasMoreValuations => _valuationCursor != null;
  List<ValuationRow> get valuationRows => [for (final v in _valuations) toValuationRow(v)];
  bool get showNoValuations => !_isLoadingValuations && _valuations.isEmpty && _valuationsError == null;

  bool get isLoadingTransactions => _isLoadingTransactions;
  String? get transactionsError => _transactionsError;
  bool get hasMoreTransactions => _transactionCursor != null;
  List<AccountTransactionRow> get transactionRows => [for (final t in _transactions) toAccountTransactionRow(t)];
  bool get showNoTransactions => !_isLoadingTransactions && _transactions.isEmpty && _transactionsError == null;

  /// First load: the first page of values and of transactions.
  Future<void> load() => Future.wait([loadValuations(), loadTransactions()]);

  Future<void> loadValuations() async {
    _isLoadingValuations = true;
    _valuationsError = null;
    _valuationCursor = null;
    notifyListeners();
    try {
      final page = await _api.getValuations(_account.id, limit: _pageSize);
      _valuations = page.valuations;
      _valuationCursor = page.nextCursor;
    } catch (error) {
      _valuationsError = messageFromError(error, fallback: 'Unable to load values.');
    } finally {
      _isLoadingValuations = false;
      notifyListeners();
    }
  }

  Future<void> loadMoreValuations() async {
    if (_isLoadingValuations || _isLoadingMoreValuations || !hasMoreValuations) return;

    _isLoadingMoreValuations = true;
    notifyListeners();
    try {
      final page = await _api.getValuations(_account.id, cursor: _valuationCursor, limit: _pageSize);
      _valuations = [..._valuations, ...page.valuations];
      _valuationCursor = page.nextCursor;
    } catch (error) {
      _valuationsError = messageFromError(error, fallback: 'Unable to load more values.');
    } finally {
      _isLoadingMoreValuations = false;
      notifyListeners();
    }
  }

  Future<void> loadTransactions() async {
    _isLoadingTransactions = true;
    _transactionsError = null;
    _transactionCursor = null;
    notifyListeners();
    try {
      final page = await _api.getAccountTransactions(_account.id, limit: _pageSize);
      _transactions = page.transactions;
      _transactionCursor = page.nextCursor;
    } catch (error) {
      _transactionsError = messageFromError(error, fallback: 'Unable to load transactions.');
    } finally {
      _isLoadingTransactions = false;
      notifyListeners();
    }
  }

  Future<void> loadMoreTransactions() async {
    if (_isLoadingTransactions || _isLoadingMoreTransactions || !hasMoreTransactions) return;

    _isLoadingMoreTransactions = true;
    notifyListeners();
    try {
      final page = await _api.getAccountTransactions(_account.id, cursor: _transactionCursor, limit: _pageSize);
      _transactions = [..._transactions, ...page.transactions];
      _transactionCursor = page.nextCursor;
    } catch (error) {
      _transactionsError = messageFromError(error, fallback: 'Unable to load more transactions.');
    } finally {
      _isLoadingMoreTransactions = false;
      notifyListeners();
    }
  }

  /// Wired to the screen's NotificationListener: loads more transactions near the bottom.
  bool handleScroll(ScrollNotification notification) {
    if (notification.metrics.extentAfter < 200) loadMoreTransactions();
    return false;
  }

  /// A value was saved in the value sheet: put it at its sorted position
  /// (newest first) and take the account's new numbers.
  void insertValuation(ValuationChange change) {
    final saved = change.valuation!;
    final index = _valuations.indexWhere((v) => saved.date.isAfter(v.date) || (saved.date == v.date && saved.id > v.id));
    if (index == -1) {
      // Older than every loaded value: paging will load it when there are more pages.
      if (!hasMoreValuations) _valuations = [..._valuations, saved];
    } else {
      _valuations = [..._valuations.take(index), saved, ..._valuations.skip(index)];
    }
    _account = change.account;
    onAccountChanged(change.account);
    notifyListeners();
  }

  /// Returns true when deleted; on failure the message is in [valuationsError].
  Future<bool> handleDeleteValuation(int valuationId) async {
    _isDeleting = true;
    _valuationsError = null;
    notifyListeners();
    try {
      final change = await _api.deleteValuation(_account.id, valuationId);
      _valuations = _valuations.where((v) => v.id != change.valuationId).toList();
      _account = change.account;
      onAccountChanged(change.account);
      return true;
    } catch (error) {
      _valuationsError = messageFromError(error, fallback: 'Unable to delete the value.');
      return false;
    } finally {
      _isDeleting = false;
      notifyListeners();
    }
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
