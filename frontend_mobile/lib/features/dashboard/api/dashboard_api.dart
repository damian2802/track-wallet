// frontend_mobile\lib\features\dashboard\api\dashboard_api.dart
import 'package:dio/dio.dart';
import '../../../core/network/api_client.dart';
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
}