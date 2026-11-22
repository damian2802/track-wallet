// frontend_mobile\lib\features\vehicles\api\vehicle_api.dart
import 'package:dio/dio.dart';

import '../../../core/network/api_client.dart';
import '../../transactions/model/transaction.dart';
import '../model/vehicle.dart';

class VehicleApi {
  VehicleApi({Dio? dio}) : _dio = dio ?? ApiClient.dio;

  final Dio _dio;
  static const _url = '/api/vehicles';

  Future<List<Vehicle>> getVehicles() async {
    final response = await _dio.get<List<dynamic>>(_url);
    final rows = response.data ?? [];
    return rows.map((row) => Vehicle.fromJson(row as Map<String, dynamic>)).toList();
  }

  Future<Vehicle> addVehicle(VehiclePayload payload) async {
    final response = await _dio.post<Map<String, dynamic>>(_url, data: payload.toJson());
    return Vehicle.fromJson(response.data ?? {});
  }

  Future<Vehicle> updateVehicle(int id, Map<String, dynamic> fields) async {
    final response = await _dio.put<Map<String, dynamic>>('$_url/$id', data: fields);
    return Vehicle.fromJson(response.data ?? {});
  }

  /// Returns the id of the deleted car (only cars without fills can be deleted).
  Future<int> deleteVehicle(int id) async {
    final response = await _dio.delete<Map<String, dynamic>>('$_url/$id');
    return int.parse(response.data!['vehicle_id'].toString());
  }

  /// Stats for one car, or all cars when [vehicleId] is null. [month] is `YYYY-MM`.
  Future<FuelStats> getFuelStats({int? vehicleId, String? month}) async {
    final path = vehicleId == null ? '$_url/fuel-stats' : '$_url/$vehicleId/fuel-stats';
    final response = await _dio.get<Map<String, dynamic>>(
      path,
      queryParameters: {'month': ?month},
    );
    return FuelStats.fromJson(response.data ?? {});
  }

  Future<MaintenanceLogPage> getMaintenanceLogs(int vehicleId, {TransactionCursor? cursor, int limit = 20}) async {
    final response = await _dio.get<Map<String, dynamic>>(
      '$_url/$vehicleId/maintenance-logs',
      queryParameters: {'limit': limit, ...?cursor?.toQuery()},
    );
    return MaintenanceLogPage.fromJson(response.data ?? {});
  }

  Future<FuelLogPage> getFuelLogs(int vehicleId, {TransactionCursor? cursor, int limit = 20}) async {
    final response = await _dio.get<Map<String, dynamic>>(
      '$_url/$vehicleId/fuel-logs',
      queryParameters: {'limit': limit, ...?cursor?.toQuery()},
    );
    return FuelLogPage.fromJson(response.data ?? {});
  }
}
