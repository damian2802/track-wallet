import 'package:flutter/widgets.dart';

import '../../../core/network/api_error.dart';
import 'auth_provider.dart';

/// State for the sign-up form. Scoped to the register route; the session
/// itself lives in the global [AuthProvider].
class RegisterFormProvider extends ChangeNotifier {
  RegisterFormProvider(this._auth);

  final AuthProvider _auth;

  final formKey = GlobalKey<FormState>();
  final nameController = TextEditingController();
  final emailController = TextEditingController();
  final passwordController = TextEditingController();
  final confirmPasswordController = TextEditingController();

  bool _isSubmitting = false;
  String? _errorMessage;

  bool get isSubmitting => _isSubmitting;
  String? get errorMessage => _errorMessage;

  /// Same rules as the backend's password-validation plugin.
  static const passwordHint = 'At least 8 characters, with an uppercase letter, a lowercase letter and a number';

  String? validateName(String? value) =>
      value == null || value.trim().isEmpty ? 'Enter your name' : null;

  String? validateEmail(String? value) {
    final email = value?.trim() ?? '';
    return email.isEmpty || !email.contains('@') ? 'Enter a valid email address' : null;
  }

  String? validatePassword(String? value) {
    final password = value ?? '';
    if (password.length < 8) return 'Use at least 8 characters';
    if (password.length > 128) return 'Use at most 128 characters';

    final missing = [
      if (!password.contains(RegExp('[A-Z]'))) 'an uppercase letter',
      if (!password.contains(RegExp('[a-z]'))) 'a lowercase letter',
      if (!password.contains(RegExp('[0-9]'))) 'a number',
    ];
    return missing.isEmpty ? null : 'Add ${missing.join(', ')}';
  }

  String? validateConfirmPassword(String? value) =>
      value != passwordController.text ? "Passwords don't match" : null;

  /// Returns true when the account was created and signed in; on failure the
  /// message is in [errorMessage].
  Future<bool> handleSubmit() async {
    if (!formKey.currentState!.validate()) return false;

    _isSubmitting = true;
    _errorMessage = null;
    notifyListeners();
    try {
      await _auth.register(
        name: nameController.text.trim(),
        email: emailController.text.trim(),
        password: passwordController.text,
      );
      return true;
    } catch (error) {
      _errorMessage = messageFromError(error, fallback: 'Sign-up failed. Please try again.');
      return false;
    } finally {
      _isSubmitting = false;
      notifyListeners();
    }
  }

  bool _disposed = false;

  @override
  void dispose() {
    nameController.dispose();
    emailController.dispose();
    passwordController.dispose();
    confirmPasswordController.dispose();
    _disposed = true;
    super.dispose();
  }

  @override
  void notifyListeners() {
    if (!_disposed) super.notifyListeners();
  }
}
