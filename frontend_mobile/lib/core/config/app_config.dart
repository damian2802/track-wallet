class AppConfig {
  AppConfig._();

  // The home server over Tailscale. Override at build time, e.g. for a local
  // dev stack: flutter run --dart-define=API_BASE_URL=http://192.168.100.128
  static const apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://orion.tailde8d27.ts.net',
  );
}
