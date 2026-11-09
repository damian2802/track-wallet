import 'package:dio/dio.dart';

import '../../../core/network/api_client.dart';
import '../model/login_result.dart';

class AuthApi {
  AuthApi({Dio? dio}) : _dio = dio ?? ApiClient.dio;

  final Dio _dio;

  Future<LoginResult> login({
    required String email,
    required String password,
  }) async {
    final response = await _dio.post<Map<String, dynamic>>(
      '/api/auth/sign-in/email',
      data: {
        'email': email,
        'password': password,
      },
    );

    final user = response.data?['user'] as Map<String, dynamic>? ?? {};
    final token = response.headers.value('set-auth-token');

    // Not a user message: the provider turns any failure into one.
    if (token == null || token.isEmpty) {
      throw StateError('sign-in response had no set-auth-token header');
    }

    return LoginResult(
      token: token,
      name: user['name'] as String? ?? 'TrackWallet User',
      email: user['email'] as String? ?? email,
    );
  }
}
