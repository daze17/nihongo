import 'package:nihongo/core/api_client.dart';

/// The user's row in the backend database.
class Account {
  const new({required this.id, this.email, this.name});

  final String id;
  final String? email;
  final String? name;
}

/// The backend's view of the signed-in user. Faked in tests.
abstract interface class AccountApi {
  /// Returns the account, creating it on the first call after sign-in.
  Future<Account> me();
}

class HttpAccountApi implements AccountApi {
  new(this._client);

  final ApiClient _client;

  @override
  Future<Account> me() async {
    final json = await _client.getJson('/v1/me');
    return Account(
      id: json['id'] as String,
      email: json['email'] as String?,
      name: json['name'] as String?,
    );
  }
}
