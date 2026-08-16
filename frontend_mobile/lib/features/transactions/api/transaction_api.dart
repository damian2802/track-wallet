// frontend_mobile\lib\features\transactions\api\transaction_api.dart
import 'package:dio/dio.dart';

import '../../../core/network/api_client.dart';
import '../model/category.dart';
import '../model/transaction.dart';

class TransactionApi {
  TransactionApi({Dio? dio}) : _dio = dio ?? ApiClient.dio;

  final Dio _dio;

  Future<List<Transaction>> getTransactions() async {
    final response = await _dio.get<Map<String, dynamic>>('/api/transactions/data');
    final rows = response.data?['rows'] as List<dynamic>? ?? [];

    return rows
        .map((row) => Transaction.fromJson(row as Map<String, dynamic>))
        .toList();
  }

  Future<List<Category>> getCategories() async {
    final response = await _dio.get<List<dynamic>>('/api/transactions/categories');
    final rows = response.data ?? [];

    return rows
        .map((row) => Category.fromJson(row as Map<String, dynamic>))
        .toList();
  }

  Future<Transaction> addTransaction({
    required int categoryId,
    required String description,
    required double amount,
    required DateTime date,
  }) async {
    final response = await _dio.post<Map<String, dynamic>>(
      '/api/transactions/data',
      data: {
        'category_id': categoryId,
        'description': description,
        'amount': amount,
        'transaction_date': date.toIso8601String().split('T').first,
      },
    );

    return Transaction.fromJson(response.data ?? {});
  }

  Future<void> deleteTransaction(int id) async {
    await _dio.delete<void>('/api/transactions/data/$id');
  }
}
