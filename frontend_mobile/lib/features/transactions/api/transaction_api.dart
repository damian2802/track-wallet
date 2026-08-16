// frontend_mobile\lib\features\transactions\api\transaction_api.dart
import 'package:dio/dio.dart';

import '../../../core/network/api_client.dart';
import '../model/category.dart';
import '../model/transaction.dart';

class TransactionApi {
  TransactionApi({Dio? dio}) : _dio = dio ?? ApiClient.dio;

  final Dio _dio;

  Future<TransactionPage> getTransactions({
    TransactionCursor? cursor,
    int limit = 20,
  }) async {
    final response = await _dio.get<Map<String, dynamic>>(
      '/api/transactions/data',
      queryParameters: {
        'limit': limit,
        if (cursor != null) ...{
          'last_id': cursor.lastId,
          'last_transaction_date': cursor.lastTransactionDate,
        },
      },
    );
    final data = response.data ?? {};
    final rows = data['rows'] as List<dynamic>? ?? [];
    final cursorJson = data['nextCursor'] as Map<String, dynamic>?;
    return TransactionPage(
      transactions: rows
          .map((row) => Transaction.fromJson(row as Map<String, dynamic>))
          .toList(),
      nextCursor: cursorJson == null
          ? null
          : TransactionCursor.fromJson(cursorJson),
    );
  }

  Future<List<Category>> getCategories() async {
    final response = await _dio.get<List<dynamic>>(
      '/api/transactions/categories',
    );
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

  // transaction_api.dart — add to TransactionApi
  Future<Transaction> updateTransaction({
    required int id,
    int? categoryId,
    String? description,
    double? amount,
    DateTime? date,
  }) async {
    final response = await _dio.put<Map<String, dynamic>>(
      '/api/transactions/data/$id',
      data: {
        if (categoryId != null) 'category_id': categoryId,
        if (description != null) 'description': description,
        if (amount != null) 'amount': amount,
        if (date != null)
          'transaction_date': date.toIso8601String().split('T').first,
      },
    );
    return Transaction.fromJson(response.data ?? {});
  }

  Future<void> deleteTransaction(int id) async {
    await _dio.delete<void>('/api/transactions/data/$id');
  }
}
