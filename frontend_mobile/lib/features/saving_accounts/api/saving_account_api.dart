// frontend_mobile\lib\features\saving_accounts\api\saving_account_api.dart
import 'package:dio/dio.dart';

import '../../../core/network/api_client.dart';
import '../../../shared/utils/format.dart';
import '../../transactions/model/transaction.dart';
import '../model/saving_account.dart';

class SavingAccountApi {
  SavingAccountApi({Dio? dio}) : _dio = dio ?? ApiClient.dio;

  final Dio _dio;
  static const _url = '/api/saving-accounts';

  Future<List<SavingAccount>> getAccounts() async {
    final response = await _dio.get<List<dynamic>>(_url);
    final rows = response.data ?? [];
    return rows.map((row) => SavingAccount.fromJson(row as Map<String, dynamic>)).toList();
  }

  Future<SavingAccount> addAccount(SavingAccountPayload payload) async {
    final response = await _dio.post<Map<String, dynamic>>(_url, data: payload.toJson());
    return SavingAccount.fromJson(response.data ?? {});
  }

  /// Sends only the fields in [changes] (name, account_type, archived).
  Future<SavingAccount> updateAccount(int id, Map<String, dynamic> changes) async {
    final response = await _dio.put<Map<String, dynamic>>('$_url/$id', data: changes);
    return SavingAccount.fromJson(response.data ?? {});
  }

  /// Returns the id of the deleted account.
  Future<int> deleteAccount(int id) async {
    final response = await _dio.delete<Map<String, dynamic>>('$_url/$id');
    return int.parse(response.data!['account_id'].toString());
  }

  Future<ValuationPage> getValuations(int id, {ValuationCursor? cursor, int limit = 20}) async {
    final response = await _dio.get<Map<String, dynamic>>(
      '$_url/$id/valuations',
      queryParameters: {'limit': limit, ...?cursor?.toQuery()},
    );
    return ValuationPage.fromJson(response.data ?? {});
  }

  Future<ValuationChange> addValuation(int id, DateTime date, double value) async {
    final response = await _dio.post<Map<String, dynamic>>(
      '$_url/$id/valuations',
      data: {'valuation_date': toApiDate(date), 'value': value},
    );
    return ValuationChange.fromJson(response.data ?? {});
  }

  Future<ValuationChange> deleteValuation(int id, int valuationId) async {
    final response = await _dio.delete<Map<String, dynamic>>('$_url/$id/valuations/$valuationId');
    return ValuationChange.fromJson(response.data ?? {});
  }

  /// The account's deposits and withdrawals, from the transactions module.
  Future<TransactionPage> getAccountTransactions(int id, {TransactionCursor? cursor, int limit = 20}) async {
    final response = await _dio.get<Map<String, dynamic>>(
      '/api/transactions/data',
      queryParameters: {'saving_account_id': id, 'limit': limit, ...?cursor?.toQuery()},
    );
    return TransactionPage.fromJson(response.data ?? {});
  }
}
