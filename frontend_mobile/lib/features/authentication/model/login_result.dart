/// What a successful sign-in gives back: the bearer token and the user.
class LoginResult {
  const LoginResult({
    required this.token,
    required this.name,
    required this.email,
  });

  final String token;
  final String name;
  final String email;
}
