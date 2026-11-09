// frontend_mobile\lib\features\categories\api\category_api.dart
import 'package:dio/dio.dart';

import '../../../core/network/api_client.dart';
import '../model/category.dart';

class CategoryApi {
  CategoryApi({Dio? dio}) : _dio = dio ?? ApiClient.dio;

  final Dio _dio;
  static const _url = '/api/categories';

  Future<List<Category>> getCategories() async {
    final response = await _dio.get<List<dynamic>>(_url);
    final rows = response.data ?? [];
    return rows.map((row) => Category.fromJson(row as Map<String, dynamic>)).toList();
  }

  Future<Category> addCategory({required String name, required String type}) async {
    final response = await _dio.post<Map<String, dynamic>>(
      _url,
      data: {'category_name': name, 'category_type': type},
    );
    return Category.fromJson(response.data ?? {});
  }

  /// Leave [type] null to keep the current type (default categories can't change it).
  Future<Category> updateCategory(int id, {required String name, String? type}) async {
    final response = await _dio.put<Map<String, dynamic>>(
      '$_url/$id',
      data: {'category_name': name, 'category_type': ?type},
    );
    return Category.fromJson(response.data ?? {});
  }

  /// A category with transactions needs [reassignTo] or [deleteTransactions].
  Future<CategoryDeletion> deleteCategory(
    int id, {
    int? reassignTo,
    bool deleteTransactions = false,
  }) async {
    final response = await _dio.delete<Map<String, dynamic>>(
      '$_url/$id',
      queryParameters: {
        'reassign_to': ?reassignTo,
        if (deleteTransactions) 'delete_transactions': 'true',
      },
    );
    return CategoryDeletion.fromJson(response.data ?? {});
  }
}
