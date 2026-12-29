import 'dart:convert';

import 'package:http/http.dart' as http;

/// The backend answered with an error, or there is no signed-in user to call it as.
class ApiException implements Exception {
  const new(this.statusCode, this.body);

  final int statusCode;
  final String body;

  @override
  String toString() => 'ApiException($statusCode): $body';
}

/// Calls the user backend as the signed-in user.
class ApiClient {
  new({
    required this.baseUrl,
    required this.accessToken,
    this.language,
    http.Client? client,
  }) : _client = client ?? http.Client();

  /// Backend address without a trailing slash, e.g. `http://localhost:3000`.
  final String baseUrl;

  /// Supplies the user's current access token, or null for a guest.
  final Future<String?> Function() accessToken;

  /// The app's language code, e.g. `mn`. The backend writes emails in it.
  final String Function()? language;
  final http.Client _client;

  /// GETs [path] (e.g. `/v1/me`) with the user's access token.
  Future<Map<String, dynamic>> getJson(String path) => _send('GET', path);

  /// POSTs to [path] with the user's access token, and [body] as JSON if given.
  Future<Map<String, dynamic>> postJson(
    String path, {
    Map<String, Object?>? body,
  }) => _send('POST', path, body: body);

  Future<Map<String, dynamic>> _send(
    String method,
    String path, {
    Map<String, Object?>? body,
  }) async {
    final token = await accessToken();
    if (token == null) throw const ApiException(401, 'not signed in');
    final request = http.Request(method, Uri.parse('$baseUrl$path'))
      ..headers.addAll({
        'Authorization': 'Bearer $token',
        'Accept': 'application/json',
        'Accept-Language': ?language?.call(),
      });
    if (body != null) {
      request
        ..headers['Content-Type'] = 'application/json'
        ..body = jsonEncode(body);
    }
    final response = await http.Response.fromStream(
      await _client.send(request).timeout(const Duration(seconds: 10)),
    );
    final answer = utf8.decode(response.bodyBytes);
    if (response.statusCode != 200) {
      throw ApiException(response.statusCode, answer);
    }
    return jsonDecode(answer) as Map<String, dynamic>;
  }
}
