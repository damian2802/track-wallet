import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../../shared/widget/submit_button.dart';
import '../provider/login_form_provider.dart';

class LoginScreen extends StatelessWidget {
  const LoginScreen({super.key});

  Future<void> _submit(BuildContext context, LoginFormProvider form) async {
    final success = await form.handleSubmit();
    if (!context.mounted) return;

    if (success) {
      Navigator.pushReplacementNamed(context, '/dashboard');
      return;
    }
    if (form.errorMessage == null) return; // validation failed; fields show why

    showDialog<void>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Login failed'),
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
    final form = context.watch<LoginFormProvider>();

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Form(
                key: form.formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Icon(Icons.account_balance_wallet,
                        size: 64, color: Theme.of(context).colorScheme.primary),
                    const SizedBox(height: 24),
                    Text(
                      'Welcome Back',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.headlineMedium,
                    ),
                    const SizedBox(height: 8),
                    const Text(
                      'Sign in to your TrackWallet',
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: 32),
                    TextFormField(
                      controller: form.emailController,
                      keyboardType: TextInputType.emailAddress,
                      enabled: !form.isSubmitting,
                      decoration: const InputDecoration(
                        labelText: 'Email address',
                      ),
                      validator: form.validateEmail,
                    ),
                    const SizedBox(height: 16),
                    TextFormField(
                      controller: form.passwordController,
                      obscureText: true,
                      enabled: !form.isSubmitting,
                      decoration: const InputDecoration(
                        labelText: 'Password',
                      ),
                      validator: form.validatePassword,
                    ),
                    const SizedBox(height: 24),
                    SubmitButton(
                      label: 'Sign In',
                      isSubmitting: form.isSubmitting,
                      onPressed: () => _submit(context, form),
                    ),
                    const SizedBox(height: 12),
                    TextButton(
                      onPressed: form.isSubmitting
                          ? null
                          : () => Navigator.pushReplacementNamed(context, '/register'),
                      child: const Text("Don't have an account? Create one"),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
