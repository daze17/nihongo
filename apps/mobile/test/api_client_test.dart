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

  test('register() and login() POST with the access token', () async {
    final seen = <String>[];
    final api = HttpAccountApi(
      ApiClient(
        baseUrl: 'http://api.test',
        accessToken: () async => 'token-1',
        client: MockClient((request) async {
          seen.add(
            '${request.method} ${request.url.path} '
            '${request.headers['Authorization']}',
          );
          return http.Response('{"id":"0b7c2a4e","email":null}', 200);
        }),
      ),
    );

    await api.register();
    final account = await api.login();

    expect(seen, [
      'POST /v1/auth/register Bearer token-1',
      'POST /v1/auth/login Bearer token-1',
    ]);
    expect(account.id, '0b7c2a4e');
    expect(account.email, isNull);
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

  test('verifyEmail() posts the code as JSON in the app language', () async {
    late http.Request seen;
    final api = HttpAccountApi(
      ApiClient(
        baseUrl: 'http://api.test',
        accessToken: () async => 'token-1',
        language: () => 'mn',
        client: MockClient((request) async {
          seen = request;
          return http.Response('{"id":"0b7c2a4e","emailVerified":true}', 200);
        }),
      ),
    );

    final account = await api.verifyEmail('042137');

    expect(seen.method, 'POST');
    expect(seen.url.path, '/v1/auth/email/verify');
    expect(seen.headers['Accept-Language'], 'mn');
    expect(seen.headers['Content-Type'], startsWith('application/json'));
    expect(jsonDecode(seen.body), {'code': '042137'});
    expect(account.emailVerified, isTrue);
  });

  test('resendEmailCode() reads when the next code may be asked for', () async {
    final api = HttpAccountApi(
      ApiClient(
        baseUrl: 'http://api.test',
        accessToken: () async => 'token-1',
        client: MockClient(
          (request) async => http.Response(
            '{"resendAvailableAt":"2026-12-30T03:01:00.000Z"}',
            200,
          ),
        ),
      ),
    );

    expect(await api.resendEmailCode(), DateTime.utc(2026, 12, 30, 3, 1));
  });

  test('an unverified account is read as unverified', () async {
    final api = HttpAccountApi(
      ApiClient(
        baseUrl: 'http://api.test',
        accessToken: () async => 'token-1',
        client: MockClient(
          (request) async =>
              http.Response('{"id":"0b7c2a4e","emailVerified":false}', 200),
        ),
      ),
    );

    expect((await api.register()).emailVerified, isFalse);
  });
}
