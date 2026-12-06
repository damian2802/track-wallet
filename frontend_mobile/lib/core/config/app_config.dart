class AppConfig {
  AppConfig._();

  // Set at build time from a gitignored config file:
  //   flutter run --dart-define-from-file=config/app_config.json
  // (copy config/app_config.example.json to start). Without it the app falls
  // back to the host machine as seen from the Android emulator.
  static const apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2',
  );
}
