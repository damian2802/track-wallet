import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../provider/register_form_provider.dart';
import '../widget/register_form.dart';

class RegisterScreen extends StatelessWidget {
  const RegisterScreen({super.key});

  Future<void> _submit(BuildContext context, RegisterFormProvider form) async {
    final success = await form.handleSubmit();
    if (!context.mounted) return;

    if (success) {
      // Signed in: the login/register screens shouldn't stay under the dashboard.
      Navigator.pushNamedAndRemoveUntil(context, '/dashboard', (route) => false);
      return;
    }
    if (form.errorMessage == null) return; // validation failed; fields show why

    showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Sign-up failed'),
        content: Text(form.errorMessage!),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            child: const Text('OK'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final form = context.watch<RegisterFormProvider>();

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: RegisterForm(
                formKey: form.formKey,
                nameController: form.nameController,
                nameValidator: form.validateName,
                emailController: form.emailController,
                emailValidator: form.validateEmail,
                passwordController: form.passwordController,
                passwordValidator: form.validatePassword,
                passwordHint: RegisterFormProvider.passwordHint,
                confirmPasswordController: form.confirmPasswordController,
                confirmPasswordValidator: form.validateConfirmPassword,
                isSubmitting: form.isSubmitting,
                onSubmit: () => _submit(context, form),
                onSignIn: () => Navigator.pushReplacementNamed(context, '/login'),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
