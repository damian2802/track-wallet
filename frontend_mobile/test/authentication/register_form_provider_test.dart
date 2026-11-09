import 'package:flutter_test/flutter_test.dart';
import 'package:track_wallet_mobile/features/authentication/provider/auth_provider.dart';
import 'package:track_wallet_mobile/features/authentication/provider/register_form_provider.dart';

void main() {
  late RegisterFormProvider form;

  setUp(() => form = RegisterFormProvider(AuthProvider()));
  tearDown(() => form.dispose());

  test('requires a name and a valid email', () {
    expect(form.validateName('  '), 'Enter your name');
    expect(form.validateName('Damian'), isNull);
    expect(form.validateEmail('not-an-email'), 'Enter a valid email address');
    expect(form.validateEmail(' me@example.com '), isNull);
  });

  test('applies the same password rules as the backend', () {
    expect(form.validatePassword('Ab1'), 'Use at least 8 characters');
    expect(form.validatePassword('A1${'a' * 127}'), 'Use at most 128 characters');
    expect(form.validatePassword('password'), 'Add an uppercase letter, a number');
    expect(form.validatePassword('PASSWORD1'), 'Add a lowercase letter');
    expect(form.validatePassword('Passw0rd123'), isNull);
  });

  test('the confirmation must match the password', () {
    form.passwordController.text = 'Passw0rd123';

    expect(form.validateConfirmPassword('Passw0rd12'), "Passwords don't match");
    expect(form.validateConfirmPassword('Passw0rd123'), isNull);
  });
}
