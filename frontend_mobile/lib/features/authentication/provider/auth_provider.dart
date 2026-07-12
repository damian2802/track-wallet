import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../api/auth_api.dart';

class AuthProvider extends ChangeNotifier {
  AuthProvider({AuthApi? authApi}) : _authApi = authApi ?? AuthApi();

  final AuthApi _authApi;
  final FlutterSecureStorage _storage = const FlutterSecureStorage();

  bool _isLoading = false;
  String? _errorMessage;
  String? _userName;
  String? _userEmail;
  String? _token;

  // State getters — similar to frontend session/loading/error state.
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  String? get userName => _userName;
  String? get userEmail => _userEmail;
  String? get token => _token;
  bool get isAuthenticated => _token != null;

  Future<bool> login({
    required String email,
    required String password,
  }) async {
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final result = await _authApi.login(
        email: email.trim(),
        password: password,
      );

      _userName = result.name;
      _userEmail = result.email;
      _token = result.token;

      await _storage.write(key: 'auth_token', value: result.token);
      await _storage.write(key: 'user_name', value: result.name);
      await _storage.write(key: 'user_email', value: result.email);

      return true;
    } on DioException catch (error) {
      final data = error.response?.data;

      _errorMessage = data is Map<String, dynamic>
          ? (data['message'] as String? ??
              data['error'] as String? ??
              'Invalid email or password.')
          : 'Unable to reach the server. Please try again.';

      return false;
    } catch (_) {
      _errorMessage = 'Something went wrong. Please try again.';
      return false;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> logout() async {
    await _storage.delete(key: 'auth_token');
    await _storage.delete(key: 'user_name');
    await _storage.delete(key: 'user_email');

    _token = null;
    _userName = null;
    _userEmail = null;
    _errorMessage = null;

    notifyListeners();
  }
}
