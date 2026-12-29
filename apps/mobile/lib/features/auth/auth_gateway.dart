import 'package:auth0_flutter/auth0_flutter.dart';
import 'package:nihongo/features/auth/account_api.dart';
import 'package:nihongo/features/auth/auth_config.dart';

class AuthUser {
  const new({
    required this.id,
    this.name,
    this.email,
    this.pictureUrl,
    this.accountId,
    this.emailVerified = true,
  });

  /// Auth0 user id, e.g. `auth0|64f1…`.
  final String id;
  final String? name;
  final String? email;
  final Uri? pictureUrl;

  /// Id of the user's row in the backend database. Null only for a restored
  /// session the API hasn't confirmed yet, e.g. while offline.
  final String? accountId;

  /// False once the backend says the email is still unverified; the app then
  /// shows only the code screen. True while the backend hasn't answered yet.
  final bool emailVerified;

  /// This user with what the backend knows about their [account].
  AuthUser withAccount(Account account) => AuthUser(
    id: id,
    name: name,
    email: email ?? account.email,
    pictureUrl: pictureUrl,
    accountId: account.id,
    emailVerified: account.emailVerified,
  );
}

/// Thrown when the person closes the login page. Not an error to show.
class SignInCancelled implements Exception {
  const new();
}

/// Everything the app needs from the identity provider. Faked in tests.
abstract interface class AuthGateway {
  /// The stored session, if any. Refreshes tokens when needed.
  Future<AuthUser?> restore();

  /// Opens Auth0's email and password page: the sign-up form when [signUp],
  /// otherwise the login form.
  Future<AuthUser> signIn({required bool signUp});

  Future<void> signOut();

  /// Drops the stored session without opening the logout page. Used when the
  /// backend refuses a user who has just signed in.
  Future<void> forget();

  /// A valid access token for the Nihongo API, refreshed if expired.
  Future<String?> accessToken();
}

class Auth0Gateway implements AuthGateway {
  new() : _auth0 = Auth0(AuthConfig.domain, AuthConfig.clientId);

  final Auth0 _auth0;

  WebAuthentication get _web =>
      _auth0.webAuthentication(scheme: AuthConfig.scheme);

  @override
  Future<AuthUser?> restore() async {
    final manager = _auth0.credentialsManager;
    if (!await manager.hasValidCredentials()) return null;
    final profile = await manager.user();
    return profile == null ? null : _toUser(profile);
  }

  @override
  Future<AuthUser> signIn({required bool signUp}) async {
    try {
      final credentials = await _web.login(
        audience: AuthConfig.audience,
        // Only the email and password form; no social buttons on the page.
        parameters: {
          'connection': AuthConfig.connection,
          if (signUp) 'screen_hint': 'signup',
        },
      );
      return _toUser(credentials.user);
    } on WebAuthenticationException catch (e) {
      if (e.isUserCancelledException) throw const SignInCancelled();
      rethrow;
    }
  }

  @override
  Future<void> signOut() async {
    try {
      await _web.logout();
    } on WebAuthenticationException catch (e) {
      // Closing the logout page still signs out locally.
      if (!e.isUserCancelledException) rethrow;
      await _auth0.credentialsManager.clearCredentials();
    }
  }

  @override
  Future<void> forget() async {
    await _auth0.credentialsManager.clearCredentials();
  }

  @override
  Future<String?> accessToken() async {
    final manager = _auth0.credentialsManager;
    if (!await manager.hasValidCredentials()) return null;
    return (await manager.credentials()).accessToken;
  }

  AuthUser _toUser(UserProfile p) => AuthUser(
    id: p.sub,
    name: p.name ?? p.nickname,
    email: p.email,
    pictureUrl: p.pictureUrl,
  );
}
