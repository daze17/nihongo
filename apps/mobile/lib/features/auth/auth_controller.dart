import 'dart:async';
import 'dart:developer';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nihongo/app/locale.dart';
import 'package:nihongo/core/api_client.dart';
import 'package:nihongo/core/api_config.dart';
import 'package:nihongo/features/auth/account_api.dart';
import 'package:nihongo/features/auth/auth_config.dart';
import 'package:nihongo/features/auth/auth_gateway.dart';

/// Null when Auth0 isn't configured for this build; the app then stays in guest mode.
final authGatewayProvider = Provider<AuthGateway?>(
  (ref) => AuthConfig.isConfigured ? Auth0Gateway() : null,
);

/// Null when sign-in or the backend URL isn't configured for this build.
/// Sign-in needs both, so this also says whether sign-in is offered.
final accountApiProvider = Provider<AccountApi?>((ref) {
  final gateway = ref.watch(authGatewayProvider);
  if (gateway == null || !ApiConfig.isConfigured) return null;
  return HttpAccountApi(
    ApiClient(
      baseUrl: ApiConfig.baseUrl,
      accessToken: gateway.accessToken,
      language: () => ref.read(localeProvider).languageCode,
    ),
  );
});

/// The signed-in user, or null for a guest.
final authProvider = AsyncNotifierProvider<AuthController, AuthUser?>(
  AuthController.new,
);

class AuthController extends AsyncNotifier<AuthUser?> {
  AuthGateway? get _gateway => ref.read(authGatewayProvider);

  @override
  Future<AuthUser?> build() async {
    final user = await _gateway?.restore();
    if (user != null) unawaited(_confirmRestored(user));
    return user;
  }

  /// Creates an account: Auth0's sign-up form, then the backend's register.
  Future<void> signUp() => _authenticate(signUp: true);

  /// Signs in: Auth0's login form, then the backend's login, which refuses
  /// anyone who never registered.
  Future<void> signIn() => _authenticate(signUp: false);

  /// The user only counts as signed in once the backend has answered;
  /// otherwise the Auth0 session is dropped and the attempt fails.
  Future<void> _authenticate({required bool signUp}) async {
    final gateway = _gateway;
    final api = ref.read(accountApiProvider);
    if (gateway == null || api == null) return;
    final previous = state;
    state = const AsyncLoading();
    try {
      final user = await gateway.signIn(signUp: signUp);
      try {
        final account = signUp ? await api.register() : await api.login();
        state = AsyncData(user.withAccount(account));
      } on Object {
        await gateway.forget();
        rethrow;
      }
    } on SignInCancelled {
      state = previous;
    } on Object catch (error, stack) {
      log('Sign-in failed', name: 'auth', error: error, stackTrace: stack);
      state = AsyncError(error, stack);
    }
  }

  /// Checks the emailed [code]. Throws the backend's [ApiException] when the
  /// code doesn't pass, so the screen can say why; the user stays signed in.
  Future<void> verifyEmail(String code) async {
    final api = ref.read(accountApiProvider);
    final user = state.value;
    if (api == null || user == null) return;
    final account = await api.verifyEmail(code);
    if (ref.mounted && state.value?.id == user.id) {
      state = AsyncData(user.withAccount(account));
    }
  }

  /// Emails a new code. Returns when the next one may be asked for, or null
  /// when there is nobody to send it to.
  Future<DateTime?> resendEmailCode() async =>
      await ref.read(accountApiProvider)?.resendEmailCode();

  Future<void> signOut() async {
    await _gateway?.signOut();
    state = const AsyncData(null);
  }

  /// Checks a stored session with the backend. A refusal signs the user out;
  /// a network failure doesn't, because the app has to open offline.
  Future<void> _confirmRestored(AuthUser user) async {
    final api = ref.read(accountApiProvider);
    if (api == null) return;
    try {
      final account = await api.me();
      if (ref.mounted && state.value?.id == user.id) {
        state = AsyncData(user.withAccount(account));
      }
    } on ApiException catch (error, stack) {
      log(
        'Stored session refused',
        name: 'auth',
        error: error,
        stackTrace: stack,
      );
      // Unauthorized, deleted or never registered: not a user of this app.
      if (!const {401, 403, 404}.contains(error.statusCode)) return;
      await _gateway?.forget();
      if (ref.mounted && state.value?.id == user.id) {
        state = const AsyncData(null);
      }
    } on Object catch (error, stack) {
      log(
        'Could not reach the API',
        name: 'auth',
        error: error,
        stackTrace: stack,
      );
    }
  }
}
