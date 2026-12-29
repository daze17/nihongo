import 'dart:async';
import 'dart:developer';

import 'package:flutter_riverpod/flutter_riverpod.dart';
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
    ApiClient(baseUrl: ApiConfig.baseUrl, accessToken: gateway.accessToken),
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

  /// Signs in with Auth0, then with the backend. The user only counts as
  /// signed in once the backend has their account; otherwise the Auth0 session
  /// is dropped and the sign-in fails.
  Future<void> signIn() async {
    final gateway = _gateway;
    final api = ref.read(accountApiProvider);
    if (gateway == null || api == null) return;
    final previous = state;
    state = const AsyncLoading();
    try {
      final user = await gateway.signIn();
      try {
        final account = await api.me();
        state = AsyncData(user.withAccount(account.id));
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
        state = AsyncData(user.withAccount(account.id));
      }
    } on ApiException catch (error, stack) {
      log(
        'Stored session refused',
        name: 'auth',
        error: error,
        stackTrace: stack,
      );
      if (error.statusCode != 401 && error.statusCode != 403) return;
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
