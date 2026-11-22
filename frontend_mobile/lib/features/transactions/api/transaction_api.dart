// frontend_mobile\lib\features\transactions\api\transaction_api.dart
import 'package:dio/dio.dart';

import '../../../core/network/api_client.dart';
import '../../categories/model/category.dart';
import '../../saving_accounts/model/saving_account.dart';
import '../../vehicles/model/vehicle.dart';
import '../model/transaction.dart';

class TransactionApi {
  TransactionApi({Dio? dio}) : _dio = dio ?? ApiClient.dio;

  final Dio _dio;
  static const _url = '/api/transactions';

  /// One page of the (filtered) list; the first page also carries the summary.
  /// [filters] are query parameters from TransactionFilters.toQuery.
  Future<TransactionPage> getTransactions({
    TransactionCursor? cursor,
    int limit = 20,
    Map<String, dynamic> filters = const {},
  }) async {
    final response = await _dio.get<Map<String, dynamic>>(
      '$_url/data',
      queryParameters: {'limit': limit, ...filters, ...?cursor?.toQuery()},
    );
    return TransactionPage.fromJson(response.data ?? {});
  }

  /// Categories for the picker, from the categories module.
  Future<List<Category>> getCategories() async {
    final response = await _dio.get<List<dynamic>>('/api/categories');
    final rows = response.data ?? [];
    return rows
        .map((row) => Category.fromJson(row as Map<String, dynamic>))
        .toList();
  }

  /// Cars for the fuel fields, from the vehicles module.
  Future<List<Vehicle>> getVehicles() async {
    final response = await _dio.get<List<dynamic>>('/api/vehicles');
    final rows = response.data ?? [];
    return rows.map((row) => Vehicle.fromJson(row as Map<String, dynamic>)).toList();
  }

  /// Accounts for the saving fields, from the saving accounts module.
  Future<List<SavingAccount>> getSavingAccounts() async {
    final response = await _dio.get<List<dynamic>>('/api/saving-accounts');
    final rows = response.data ?? [];
    return rows.map((row) => SavingAccount.fromJson(row as Map<String, dynamic>)).toList();
  }

  Future<Transaction> addTransaction(TransactionPayload payload) async {
    final response = await _dio.post<Map<String, dynamic>>(
      '$_url/data',
      data: payload.toJson(),
    );
    return Transaction.fromJson(response.data ?? {});
  }

  Future<Transaction> updateTransaction(int id, TransactionPayload payload) async {
    final response = await _dio.put<Map<String, dynamic>>(
      '$_url/data/$id',
      data: payload.toJson(),
    );
    return Transaction.fromJson(response.data ?? {});
  }

  /// Returns the id of the deleted transaction, as the backend sends it.
  Future<int> deleteTransaction(int id) async {
    final response = await _dio.delete<Map<String, dynamic>>('$_url/data/$id');
    return int.parse(response.data!['transaction_id'].toString());
  }
}
