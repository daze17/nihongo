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
  new({required this.baseUrl, required this.accessToken, http.Client? client})
    : _client = client ?? http.Client();

  /// Backend address without a trailing slash, e.g. `http://localhost:3000`.
  final String baseUrl;

  /// Supplies the user's current access token, or null for a guest.
  final Future<String?> Function() accessToken;
  final http.Client _client;

  /// GETs [path] (e.g. `/v1/me`) with the user's access token.
  Future<Map<String, dynamic>> getJson(String path) async {
    final token = await accessToken();
    if (token == null) throw const ApiException(401, 'not signed in');
    final response = await _client
        .get(
          Uri.parse('$baseUrl$path'),
          headers: {
            'Authorization': 'Bearer $token',
            'Accept': 'application/json',
          },
        )
        .timeout(const Duration(seconds: 10));
    final body = utf8.decode(response.bodyBytes);
    if (response.statusCode != 200) {
      throw ApiException(response.statusCode, body);
    }
    return jsonDecode(body) as Map<String, dynamic>;
  }
}
