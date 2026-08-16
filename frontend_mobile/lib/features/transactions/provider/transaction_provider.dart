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

  bool _isLoading = false;
  bool _isSubmitting = false;
  String? _errorMessage;
  List<Transaction> _transactions = [];
  List<Category> _categories = [];

  bool get isLoading => _isLoading;
  bool get isSubmitting => _isSubmitting;
  String? get errorMessage => _errorMessage;
  List<Transaction> get transactions => List.unmodifiable(_transactions);
  List<Category> get categories => List.unmodifiable(_categories);

  Future<void> load() async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final results = await Future.wait([
        _transactionApi.getTransactions(),
        _transactionApi.getCategories(),
      ]);
      _transactions = results[0] as List<Transaction>;
      _categories = results[1] as List<Category>;
    } on DioException catch (error) {
      _errorMessage = _messageFromError(error);
    } catch (_) {
      _errorMessage = 'Unable to load transactions.';
    } finally {
      _isLoading = false;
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

  Future<void> delete(int id) async {
    try {
      await _transactionApi.deleteTransaction(id);
      _transactions = _transactions.where((transaction) => transaction.id != id).toList();
    } on DioException catch (error) {
      _errorMessage = _messageFromError(error);
    } finally {
      notifyListeners();
    }
  }

  String _messageFromError(DioException error) {
    final data = error.response?.data;
    if (data is Map<String, dynamic>) {
      return data['message'] as String? ?? data['error'] as String? ?? 'Request failed.';
    }
    return 'Unable to reach the server.';
  }
}
