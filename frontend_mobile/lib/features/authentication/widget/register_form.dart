import 'package:flutter/material.dart';

import '../../../shared/widget/submit_button.dart';

/// Pure sign-up form. Controllers and validators come in from the provider.
class RegisterForm extends StatelessWidget {
  const RegisterForm({
    super.key,
    required this.formKey,
    required this.nameController,
    required this.nameValidator,
    required this.emailController,
    required this.emailValidator,
    required this.passwordController,
    required this.passwordValidator,
    required this.passwordHint,
    required this.confirmPasswordController,
    required this.confirmPasswordValidator,
    required this.isSubmitting,
    required this.onSubmit,
    required this.onSignIn,
  });

  final GlobalKey<FormState> formKey;
  final TextEditingController nameController;
  final FormFieldValidator<String> nameValidator;
  final TextEditingController emailController;
  final FormFieldValidator<String> emailValidator;
  final TextEditingController passwordController;
  final FormFieldValidator<String> passwordValidator;
  final String passwordHint;
  final TextEditingController confirmPasswordController;
  final FormFieldValidator<String> confirmPasswordValidator;
  final bool isSubmitting;
  final VoidCallback onSubmit;
  final VoidCallback onSignIn;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);

    return Form(
      key: formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Icon(Icons.account_balance_wallet, size: 64, color: theme.colorScheme.primary),
          const SizedBox(height: 24),
          Text('Create Account', textAlign: TextAlign.center, style: theme.textTheme.headlineMedium),
          const SizedBox(height: 8),
          const Text('Start tracking your wallet', textAlign: TextAlign.center),
          const SizedBox(height: 32),
          TextFormField(
            controller: nameController,
            enabled: !isSubmitting,
            textCapitalization: TextCapitalization.words,
            autofillHints: const [AutofillHints.name],
            textInputAction: TextInputAction.next,
            decoration: const InputDecoration(labelText: 'Full name'),
            validator: nameValidator,
          ),
          const SizedBox(height: 16),
          TextFormField(
            controller: emailController,
            enabled: !isSubmitting,
            keyboardType: TextInputType.emailAddress,
            autofillHints: const [AutofillHints.email],
            textInputAction: TextInputAction.next,
            decoration: const InputDecoration(labelText: 'Email address'),
            validator: emailValidator,
          ),
          const SizedBox(height: 16),
          TextFormField(
            controller: passwordController,
            enabled: !isSubmitting,
            obscureText: true,
            autofillHints: const [AutofillHints.newPassword],
            textInputAction: TextInputAction.next,
            decoration: InputDecoration(
              labelText: 'Password',
              helperText: passwordHint,
              helperMaxLines: 2,
            ),
            validator: passwordValidator,
          ),
          const SizedBox(height: 16),
          TextFormField(
            controller: confirmPasswordController,
            enabled: !isSubmitting,
            obscureText: true,
            textInputAction: TextInputAction.done,
            onFieldSubmitted: (_) => onSubmit(),
            decoration: const InputDecoration(labelText: 'Confirm password'),
            validator: confirmPasswordValidator,
          ),
          const SizedBox(height: 24),
          SubmitButton(label: 'Create Account', isSubmitting: isSubmitting, onPressed: onSubmit),
          const SizedBox(height: 12),
          TextButton(
            onPressed: isSubmitting ? null : onSignIn,
            child: const Text('Already have an account? Sign in'),
          ),
        ],
      ),
    );
  }
}
