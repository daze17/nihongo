/// Backend settings, passed at build time:
/// `flutter run --dart-define-from-file=config/dev.json` (see config/dev.example.json).
abstract final class ApiConfig {
  /// Base URL of the user backend, without a trailing slash.
  /// On the Android emulator the host machine is `http://10.0.2.2:3000`.
  static const baseUrl = String.fromEnvironment('API_BASE_URL');

  static bool get isConfigured => baseUrl.isNotEmpty;
}
