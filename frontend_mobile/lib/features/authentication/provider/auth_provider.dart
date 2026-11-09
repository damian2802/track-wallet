import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../../../core/config/storage_keys.dart';
import '../api/auth_api.dart';
import '../model/login_result.dart';

/// Global session state. Form state (controllers, submitting, errors) lives in
/// the scoped LoginFormProvider / RegisterFormProvider, which call [login] / [register].
class AuthProvider extends ChangeNotifier {
  AuthProvider({AuthApi? authApi}) : _authApi = authApi ?? AuthApi();

  final AuthApi _authApi;
  final FlutterSecureStorage _storage = const FlutterSecureStorage();

  String? _userName;
  String? _userEmail;
  String? _token;

  String? get userName => _userName;
  String? get userEmail => _userEmail;
  String? get token => _token;
  bool get isAuthenticated => _token != null;

  /// Signs in and stores the session. Throws on failure; the caller turns the
  /// error into a message.
  Future<void> login({
    required String email,
    required String password,
  }) async {
    await _saveSession(await _authApi.login(email: email, password: password));
  }

  /// Creates the account and stores the session (the backend signs the new
  /// user in). Throws on failure; the caller turns the error into a message.
  Future<void> register({
    required String name,
    required String email,
    required String password,
  }) async {
    await _saveSession(await _authApi.register(name: name, email: email, password: password));
  }

  Future<void> _saveSession(LoginResult result) async {
    await _storage.write(key: StorageKeys.authToken, value: result.token);
    await _storage.write(key: StorageKeys.userName, value: result.name);
    await _storage.write(key: StorageKeys.userEmail, value: result.email);

    _userName = result.name;
    _userEmail = result.email;
    _token = result.token;
    notifyListeners();
  }

  Future<void> logout() async {
    await _storage.delete(key: StorageKeys.authToken);
    await _storage.delete(key: StorageKeys.userName);
    await _storage.delete(key: StorageKeys.userEmail);

    _token = null;
    _userName = null;
    _userEmail = null;

    notifyListeners();
  }
}
