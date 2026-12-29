import 'package:nihongo/core/api_client.dart';

/// The user's row in the backend database.
class Account {
  const new({
    required this.id,
    this.email,
    this.name,
    this.emailVerified = true,
  });

  final String id;
  final String? email;
  final String? name;

  /// False until the user has typed in the code the backend emailed them.
  final bool emailVerified;
}

/// The backend's accounts. Auth0 proves who someone is; these calls decide
/// whether they have an account in the app. Faked in tests.
abstract interface class AccountApi {
  /// Creates the account for the user who just signed up. Safe to repeat.
  Future<Account> register();

  /// Signs in a registered user. Fails with a 404 [ApiException] for someone
  /// who has an Auth0 login but never registered.
  Future<Account> login();

  /// The signed-in user's account, used to check a stored session.
  Future<Account> me();

  /// Checks the 6-digit [code] from the verification email. Fails with a 400
  /// [ApiException] for a wrong or expired code and a 429 after too many.
  Future<Account> verifyEmail(String code);

  /// Emails a new code. Returns when the next one may be asked for; fails
  /// with a 429 [ApiException] when asked again within a minute.
  Future<DateTime> resendEmailCode();
}

class HttpAccountApi implements AccountApi {
  new(this._client);

  final ApiClient _client;

  @override
  Future<Account> register() async =>
      _account(await _client.postJson('/v1/auth/register'));

  @override
  Future<Account> login() async =>
      _account(await _client.postJson('/v1/auth/login'));

  @override
  Future<Account> me() async => _account(await _client.getJson('/v1/me'));

  @override
  Future<Account> verifyEmail(String code) async => _account(
    await _client.postJson('/v1/auth/email/verify', body: {'code': code}),
  );

  @override
  Future<DateTime> resendEmailCode() async {
    final json = await _client.postJson('/v1/auth/email/resend');
    return DateTime.parse(json['resendAvailableAt'] as String);
  }

  Account _account(Map<String, dynamic> json) => Account(
    id: json['id'] as String,
    email: json['email'] as String?,
    name: json['name'] as String?,
    emailVerified: json['emailVerified'] != false,
  );
}
