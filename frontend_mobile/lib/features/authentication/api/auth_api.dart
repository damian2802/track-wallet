import 'package:dio/dio.dart';

import '../../../core/network/api_client.dart';

class LoginResult {
  const LoginResult({
    required this.token,
    required this.name,
    required this.email,
  });

  final String token;
  final String name;
  final String email;
}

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

    if (token == null || token.isEmpty) {
      throw Exception('The server did not return an authentication token.');
    }

    return LoginResult(
      token: token,
      name: user['name'] as String? ?? 'TrackWallet User',
      email: user['email'] as String? ?? email,
    );
  }
}
