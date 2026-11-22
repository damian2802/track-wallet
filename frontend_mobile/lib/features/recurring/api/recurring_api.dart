// frontend_mobile\lib\features\recurring\api\recurring_api.dart
import 'package:dio/dio.dart';

import '../../../core/network/api_client.dart';
import '../../categories/model/category.dart';
import '../../saving_accounts/model/saving_account.dart';
import '../model/recurring_item.dart';

class RecurringApi {
  RecurringApi({Dio? dio}) : _dio = dio ?? ApiClient.dio;

  final Dio _dio;
  static const _url = '/api/recurring';

  /// A user's recurring items are a small list, so not paginated.
  Future<List<RecurringItem>> getRecurring() async {
    final response = await _dio.get<List<dynamic>>(_url);
    final rows = response.data ?? [];
    return rows.map((row) => RecurringItem.fromJson(row as Map<String, dynamic>)).toList();
  }

  Future<RecurringItem> addRecurring(RecurringPayload payload) async {
    final response = await _dio.post<Map<String, dynamic>>(_url, data: payload.toJson());
    return RecurringItem.fromJson(response.data ?? {});
  }

  /// [fields] is a partial UpdateRecurringDto (e.g. `{'active': false}`).
  Future<RecurringItem> updateRecurring(int id, Map<String, dynamic> fields) async {
    final response = await _dio.put<Map<String, dynamic>>('$_url/$id', data: fields);
    return RecurringItem.fromJson(response.data ?? {});
  }

  /// Returns the id of the deleted item. Transactions it already added are kept.
  Future<int> deleteRecurring(int id) async {
    final response = await _dio.delete<Map<String, dynamic>>('$_url/$id');
    return int.parse(response.data!['recurring_id'].toString());
  }

  /// Categories for the picker, from the categories module.
  Future<List<Category>> getCategories() async {
    final response = await _dio.get<List<dynamic>>('/api/categories');
    final rows = response.data ?? [];
    return rows.map((row) => Category.fromJson(row as Map<String, dynamic>)).toList();
  }

  /// Accounts for a Saving item, from the saving accounts module.
  Future<List<SavingAccount>> getSavingAccounts() async {
    final response = await _dio.get<List<dynamic>>('/api/saving-accounts');
    final rows = response.data ?? [];
    return rows.map((row) => SavingAccount.fromJson(row as Map<String, dynamic>)).toList();
  }
}
