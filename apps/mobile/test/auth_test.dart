import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:nihongo/app/app.dart';
import 'package:nihongo/app/theme.dart';
import 'package:nihongo/features/auth/account_api.dart';
import 'package:nihongo/features/auth/auth_controller.dart';
import 'package:nihongo/features/auth/auth_gateway.dart';

import 'helpers.dart';

class FakeGateway implements AuthGateway {
  new({this.cancel = false});

  final bool cancel;
  int signIns = 0;
  bool signedOut = false;
  bool forgotten = false;

  @override
  Future<AuthUser?> restore() async => null;

  @override
  Future<AuthUser> signIn() async {
    signIns++;
    if (cancel) throw const SignInCancelled();
    return const AuthUser(id: 'auth0|42', name: 'Бат', email: 'bat@example.mn');
  }

  @override
  Future<void> signOut() async => signedOut = true;

  @override
  Future<void> forget() async => forgotten = true;

  @override
  Future<String?> accessToken() async => 'token';
}

class FakeAccountApi implements AccountApi {
  new({this.offline = false});

  final bool offline;
  int calls = 0;

  @override
  Future<Account> me() async {
    calls++;
    if (offline) throw Exception('no network');
    return const Account(id: 'account-1', email: 'bat@example.mn');
  }
}

/// Starts the app and finishes the first onboarding screen. With a gateway,
/// that lands on the sign-in step.
Future<void> finishOnboarding(
  WidgetTester tester,
  AuthGateway? gateway, {
  AccountApi? api,
}) async {
  preparePhone(tester);
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        authGatewayProvider.overrideWithValue(gateway),
        accountApiProvider.overrideWithValue(
          gateway == null ? null : api ?? FakeAccountApi(),
        ),
      ],
      child: NihongoApp(fonts: AppFonts.system()),
    ),
  );
  await tester.pumpAndSettle();
  await tester.tap(find.text('Надад ангийн код байна'));
  await tester.pumpAndSettle();
}

Future<void> openProfile(WidgetTester tester, AuthGateway? gateway) async {
  await finishOnboarding(tester, gateway);
  if (gateway != null) {
    await tester.tap(find.text('Одоохондоо алгасах'));
    await tester.pumpAndSettle();
  }
  await tester.tap(find.text('Анги'));
  await tester.pumpAndSettle();
  await tester.tap(find.byTooltip('Профайл'));
  await tester.pumpAndSettle();
}

/// Scrolls the profile list until [finder] is on screen, then taps it.
Future<void> tapVisible(WidgetTester tester, Finder finder) async {
  await tester.scrollUntilVisible(finder, 200);
  await tester.pumpAndSettle();
  await tester.tap(finder);
  await tester.pumpAndSettle();
}

AuthUser? currentUser(WidgetTester tester) =>
    ProviderScope.containerOf(tester.element(find.byType(NihongoApp)))
        .read(authProvider)
        .value;

void main() {
  testWidgets('onboarding offers sign-in, which registers with the API', (
    tester,
  ) async {
    final gateway = FakeGateway();
    final api = FakeAccountApi();
    await finishOnboarding(tester, gateway, api: api);

    expect(find.text('Нэвтэрч ахицаа хадгал'), findsOneWidget);
    await tester.tap(buttonText('И-мэйлээр нэвтрэх'));
    await tester.pumpAndSettle();

    expect(gateway.signIns, 1);
    expect(api.calls, 1);
    expect(currentUser(tester)?.accountId, 'account-1');
    // Signed in: onboarding is over and the tabs are showing.
    expect(find.text('Анги'), findsOneWidget);
    expect(find.text('Одоохондоо алгасах'), findsNothing);
  });

  testWidgets('the sign-in step can be skipped', (tester) async {
    final gateway = FakeGateway();
    await finishOnboarding(tester, gateway);

    await tester.tap(find.text('Одоохондоо алгасах'));
    await tester.pumpAndSettle();

    expect(gateway.signIns, 0);
    expect(find.text('Анги'), findsOneWidget);
  });

  testWidgets('sign-in fails when the backend has no account for the user', (
    tester,
  ) async {
    final gateway = FakeGateway();
    final api = FakeAccountApi(offline: true);
    await finishOnboarding(tester, gateway, api: api);

    await tester.tap(buttonText('И-мэйлээр нэвтрэх'));
    await tester.pumpAndSettle();

    expect(api.calls, 1);
    expect(gateway.forgotten, isTrue);
    expect(currentUser(tester), isNull);
    expect(find.text('Нэвтэрч чадсангүй. Дахин оролдоно уу.'), findsOneWidget);
    // Still on the sign-in step, where skipping remains possible.
    expect(find.text('Одоохондоо алгасах'), findsOneWidget);
  });

  testWidgets('signing in shows the account', (tester) async {
    final gateway = FakeGateway();
    await openProfile(tester, gateway);

    await tapVisible(tester, find.text('И-мэйлээр нэвтрэх'));

    expect(gateway.signIns, 1);
    expect(find.text('Бат'), findsWidgets);
    expect(find.text('Нэвтэрсэн: bat@example.mn'), findsOneWidget);

    await tapVisible(tester, find.text('Гарах'));
    expect(gateway.signedOut, isTrue);
    expect(find.text('И-мэйлээр нэвтрэх'), findsOneWidget);
  });

  testWidgets('closing the login page keeps the guest state quietly', (
    tester,
  ) async {
    await openProfile(tester, FakeGateway(cancel: true));

    await tapVisible(tester, find.text('И-мэйлээр нэвтрэх'));

    expect(find.text('Нэвтэрч чадсангүй. Дахин оролдоно уу.'), findsNothing);
    expect(find.text('И-мэйлээр нэвтрэх'), findsOneWidget);
  });

  testWidgets('without Auth0 config the buttons are disabled', (tester) async {
    await openProfile(tester, null);

    final email = find.text('И-мэйлээр нэвтрэх');
    await tester.scrollUntilVisible(email, 200);

    expect(
      find.text('Энэ хувилбарт нэвтрэх тохиргоо хийгдээгүй байна.'),
      findsOneWidget,
    );
    final button = tester.widget<ButtonStyleButton>(
      find.ancestor(of: email, matching: find.bySubtype<ButtonStyleButton>()),
    );
    expect(button.onPressed, isNull);
  });
}
