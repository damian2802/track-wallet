import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import 'auth_provider.dart';

/// State for the login form. Scoped to the login route; the session itself
/// lives in the global [AuthProvider].
class LoginFormProvider extends ChangeNotifier {
  LoginFormProvider(this._auth);

  final AuthProvider _auth;

  final formKey = GlobalKey<FormState>();
  final emailController = TextEditingController();
  final passwordController = TextEditingController();

  bool _isSubmitting = false;
  String? _errorMessage;

  bool get isSubmitting => _isSubmitting;
  String? get errorMessage => _errorMessage;

  String? validateEmail(String? value) =>
      value == null || !value.contains('@') ? 'Enter a valid email address' : null;

  String? validatePassword(String? value) =>
      value == null || value.isEmpty ? 'Enter your password' : null;

  /// Returns true when signed in; on failure the message is in [errorMessage].
  Future<bool> handleSubmit() async {
    if (!formKey.currentState!.validate()) return false;

    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      await _auth.login(
        email: emailController.text.trim(),
        password: passwordController.text,
      );
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Login failed. Please try again.');
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  bool _disposed = false;

  @override
  void dispose() {
    emailController.dispose();
    passwordController.dispose();
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}
