import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../../../core/config/storage_keys.dart';
import '../../../core/network/api_error.dart';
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

      await _storage.write(key: StorageKeys.authToken, value: result.token);
      await _storage.write(key: StorageKeys.userName, value: result.name);
      await _storage.write(key: StorageKeys.userEmail, value: result.email);

      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Login failed. Please try again.');
      return false;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> logout() async {
    await _storage.delete(key: StorageKeys.authToken);
    await _storage.delete(key: StorageKeys.userName);
    await _storage.delete(key: StorageKeys.userEmail);

    _token = null;
    _userName = null;
    _userEmail = null;
    _errorMessage = null;

    notifyListeners();
  }
}
