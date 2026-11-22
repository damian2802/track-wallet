// frontend_mobile\lib\features\dashboard\api\dashboard_api.dart
import 'package:dio/dio.dart';
import '../../../core/network/api_client.dart';
import '../../recurring/model/recurring_item.dart';
import '../../saving_accounts/model/saving_account.dart';
import '../../vehicles/model/vehicle.dart';
import '../model/category_breakdown.dart';
import '../model/dashboard_data.dart';

class DashboardApi {
  DashboardApi({Dio? dio}) : _dio = dio ?? ApiClient.dio;

  final Dio _dio;
  static const _url = '/api/dashboard';

  Future<DashboardData> getDashboardData({String? month}) async {
    final response = await _dio.get(
      _url,
      queryParameters: month != null ? {'month': month} : null,
    );
    return DashboardData.fromJson(response.data as Map<String, dynamic>);
  }

  /// Accounts for the Accounts section, from the saving accounts module.
  Future<List<SavingAccount>> getSavingAccounts() async {
    final response = await _dio.get<List<dynamic>>('/api/saving-accounts');
    final rows = response.data ?? [];
    return rows.map((row) => SavingAccount.fromJson(row as Map<String, dynamic>)).toList();
  }

  /// Cars, only to know whether to show the Vehicles section.
  Future<List<Vehicle>> getVehicles() async {
    final response = await _dio.get<List<dynamic>>('/api/vehicles');
    final rows = response.data ?? [];
    return rows.map((row) => Vehicle.fromJson(row as Map<String, dynamic>)).toList();
  }

  /// Recurring items due in the next [days] days and this month's recurring
  /// totals, from the recurring module.
  Future<UpcomingRecurring> getUpcomingRecurring({int days = 7}) async {
    final response = await _dio.get<Map<String, dynamic>>(
      '/api/recurring/upcoming',
      queryParameters: {'days': days},
    );
    return UpcomingRecurring.fromJson(response.data ?? {});
  }

  /// Expenses or income per category; [month] is "YYYY-MM-DD" (any day), null for all time.
  Future<CategoryBreakdown> getCategoryBreakdown({required String type, String? month}) async {
    final response = await _dio.get<Map<String, dynamic>>(
      '/api/dashboard/categories',
      queryParameters: {'type': type, 'month': ?month},
    );
    return CategoryBreakdown.fromJson(response.data ?? {});
  }

  /// All cars together; month is "YYYY-MM", null for all time.
  Future<FuelStats> getAllFuelStats({String? month}) async {
    final response = await _dio.get<Map<String, dynamic>>(
      '/api/vehicles/fuel-stats',
      queryParameters: {'month': ?month},
    );
    return FuelStats.fromJson(response.data ?? {});
  }
}
