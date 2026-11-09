import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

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
                        border: OutlineInputBorder(),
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
                        border: OutlineInputBorder(),
                      ),
                      validator: form.validatePassword,
                    ),
                    const SizedBox(height: 24),
                    FilledButton(
                      onPressed: form.isSubmitting ? null : () => _submit(context, form),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 12),
                        child: form.isSubmitting
                            ? const SizedBox(
                                height: 20,
                                width: 20,
                                child:
                                    CircularProgressIndicator(strokeWidth: 2),
                              )
                            : const Text('Sign In'),
                      ),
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
