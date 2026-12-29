import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:nihongo/core/api_client.dart';
import 'package:nihongo/features/auth/account_api.dart';

void main() {
  test('me() sends the access token and reads the account', () async {
    late http.Request seen;
    final api = HttpAccountApi(
      ApiClient(
        baseUrl: 'http://api.test',
        accessToken: () async => 'token-1',
        client: MockClient((request) async {
          seen = request;
          return http.Response.bytes(
            utf8.encode(
              '{"id":"0b7c2a4e","email":"bat@example.mn","name":"Бат"}',
            ),
            200,
          );
        }),
      ),
    );

    final account = await api.me();

    expect(seen.url.toString(), 'http://api.test/v1/me');
    expect(seen.headers['Authorization'], 'Bearer token-1');
    expect(account.id, '0b7c2a4e');
    expect(account.email, 'bat@example.mn');
    expect(account.name, 'Бат');
  });

  test('an error status becomes an ApiException', () async {
    final client = ApiClient(
      baseUrl: 'http://api.test',
      accessToken: () async => 'token-1',
      client: MockClient((_) async => http.Response('nope', 401)),
    );

    await expectLater(
      client.getJson('/v1/me'),
      throwsA(
        isA<ApiException>().having((e) => e.statusCode, 'statusCode', 401),
      ),
    );
  });

  test('a guest never reaches the network', () async {
    var called = false;
    final client = ApiClient(
      baseUrl: 'http://api.test',
      accessToken: () async => null,
      client: MockClient((_) async {
        called = true;
        return http.Response('{}', 200);
      }),
    );

    await expectLater(client.getJson('/v1/me'), throwsA(isA<ApiException>()));
    expect(called, isFalse);
  });
}
