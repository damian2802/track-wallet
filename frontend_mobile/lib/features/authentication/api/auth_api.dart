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

    return _toResult(response, email);
  }

  /// Creates the account. The backend signs the new user in straight away and
  /// creates their default categories.
  Future<LoginResult> register({
    required String name,
    required String email,
    required String password,
  }) async {
    final response = await _dio.post<Map<String, dynamic>>(
      '/api/auth/sign-up/email',
      data: {
        'name': name,
        'email': email,
        'password': password,
      },
    );

    return _toResult(response, email);
  }

  // Sign-in and sign-up both return the user, and the bearer token in a header.
  LoginResult _toResult(Response<Map<String, dynamic>> response, String email) {
    final user = response.data?['user'] as Map<String, dynamic>? ?? {};
    final token = response.headers.value('set-auth-token');

    // Not a user message: the provider turns any failure into one.
    if (token == null || token.isEmpty) {
      throw StateError('auth response had no set-auth-token header');
    }

    return LoginResult(
      token: token,
      name: user['name'] as String? ?? 'TrackWallet User',
      email: user['email'] as String? ?? email,
    );
  }
}
