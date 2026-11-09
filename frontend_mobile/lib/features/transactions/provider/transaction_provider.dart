// frontend_mobile\lib\features\transactions\provider\transaction_provider.dart
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart' hide Category;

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
    print('[TransactionProvider] load() start');
    _isLoading = true;
    _errorMessage = null;
    _cursor = null;
    notifyListeners();
    try {
      final page = await _transactionApi.getTransactions(limit: _pageSize);
      _transactions = page.transactions;
      _cursor = page.nextCursor;
      print('[TransactionProvider] load() ok: ${page.transactions.length} rows, '
          'hasMore=${page.nextCursor != null}');
    } on DioException catch (error) {
      _errorMessage = _messageFromError(error);
      print('[TransactionProvider] load() DioException: '
          '${error.response?.statusCode} ${error.requestOptions.uri}');
    } catch (error) {
      _errorMessage = 'Unable to load transactions.';
      print('[TransactionProvider] load() unexpected error: $error');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> loadMore() async {
    if (_isLoadingMore || _isLoading || !hasMore) {
      print('[TransactionProvider] loadMore() skipped: '
          'isLoadingMore=$_isLoadingMore isLoading=$_isLoading hasMore=$hasMore');
      return;
    }
    print('[TransactionProvider] loadMore() start from cursor=${_cursor?.lastId}');
    _isLoadingMore = true;
    notifyListeners();
    try {
      final page = await _transactionApi.getTransactions(
        cursor: _cursor,
        limit: _pageSize,
      );
      _transactions = [..._transactions, ...page.transactions];
      _cursor = page.nextCursor;
      print('[TransactionProvider] loadMore() ok: +${page.transactions.length} rows '
          '(total=${_transactions.length}), hasMore=${page.nextCursor != null}');
    } on DioException catch (error) {
      _errorMessage = _messageFromError(error);
      print('[TransactionProvider] loadMore() DioException: '
          '${error.response?.statusCode} ${error.requestOptions.uri}');
    } catch (error) {
      _errorMessage = 'Unable to load more transactions.';
      print('[TransactionProvider] loadMore() unexpected error: $error');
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
    } on DioException catch (error) {
      _errorMessage = _messageFromError(error);
    } catch (_) {
      _errorMessage = 'Unable to load categories.';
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
        categoryId: categoryId,
        description: description,
        amount: amount,
        date: date,
      );
      await load();
      return true;
    } on DioException catch (error) {
      _errorMessage = _messageFromError(error);
      return false;
    } catch (_) {
      _errorMessage = 'Unable to add the transaction.';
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
        id: id,
        categoryId: categoryId,
        description: description,
        amount: amount,
        date: date,
      );
      await load();
      return true;
    } on DioException catch (error) {
      _errorMessage = _messageFromError(error);
      return false;
    } catch (_) {
      _errorMessage = 'Unable to update the transaction.';
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  Future<void> delete(int id) async {
    try {
      await _transactionApi.deleteTransaction(id);
      _transactions = _transactions
          .where((transaction) => transaction.id != id)
          .toList();
    } on DioException catch (error) {
      _errorMessage = _messageFromError(error);
    } finally {
      notifyListeners();
    }
  }

  String _messageFromError(DioException error) {
    final data = error.response?.data;
    if (data is Map<String, dynamic>) {
      return data['message'] as String? ??
          data['error'] as String? ??
          'Request failed.';
    }
    return 'Unable to reach the server.';
  }
}
