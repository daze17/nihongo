import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:nihongo/app/app.dart';
import 'package:nihongo/app/theme.dart';
import 'package:nihongo/core/api_client.dart';
import 'package:nihongo/features/auth/account_api.dart';
import 'package:nihongo/features/auth/auth_controller.dart';
import 'package:nihongo/features/auth/auth_gateway.dart';

import 'helpers.dart';

class FakeGateway implements AuthGateway {
  new({this.cancel = false});

  final bool cancel;

  /// One entry per attempt: true for the sign-up form, false for login.
  final List<bool> attempts = [];
  bool signedOut = false;
  bool forgotten = false;

  @override
  Future<AuthUser?> restore() async => null;

  @override
  Future<AuthUser> signIn({required bool signUp}) async {
    attempts.add(signUp);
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

/// A backend where only [registered] people can log in, and where the email
/// counts as verified once the code `123456` has been entered.
class FakeAccountApi implements AccountApi {
  new({this.registered = true, this.verified = true});

  bool registered;
  bool verified;
  final List<String> calls = [];

  Account get _account => Account(
    id: 'account-1',
    email: 'bat@example.mn',
    emailVerified: verified,
  );

  @override
  Future<Account> register() async {
    calls.add('register');
    registered = true;
    return _account;
  }

  @override
  Future<Account> login() async {
    calls.add('login');
    if (!registered) throw const ApiException(404, 'Not registered');
    return _account;
  }

  @override
  Future<Account> me() async {
    calls.add('me');
    if (!registered) throw const ApiException(404, 'Not registered');
    return _account;
  }

  @override
  Future<Account> verifyEmail(String code) async {
    calls.add('verify $code');
    if (code != '123456') throw const ApiException(400, 'Wrong code');
    verified = true;
    return _account;
  }

  @override
  Future<DateTime> resendEmailCode() async {
    calls.add('resend');
    return DateTime.now().add(const Duration(seconds: 60));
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
  testWidgets('signing up in onboarding registers the account', (tester) async {
    final gateway = FakeGateway();
    final api = FakeAccountApi(registered: false);
    await finishOnboarding(tester, gateway, api: api);

    expect(find.text('Нэвтэрч ахицаа хадгал'), findsOneWidget);
    await tester.tap(buttonText('Бүртгүүлэх'));
    await tester.pumpAndSettle();

    expect(gateway.attempts, [true]);
    expect(api.calls, ['register']);
    expect(currentUser(tester)?.accountId, 'account-1');
    // Signed in: onboarding is over and the tabs are showing.
    expect(find.text('Анги'), findsOneWidget);
    expect(find.text('Одоохондоо алгасах'), findsNothing);
  });

  testWidgets('a new sign-up has to enter the emailed code first', (
    tester,
  ) async {
    final gateway = FakeGateway();
    final api = FakeAccountApi(registered: false, verified: false);
    await finishOnboarding(tester, gateway, api: api);

    await tester.tap(buttonText('Бүртгүүлэх'));
    await tester.pumpAndSettle();

    // Signed in, but held on the code screen instead of the tabs.
    expect(find.text('Имэйлээ баталгаажуул'), findsOneWidget);
    expect(find.textContaining('bat@example.mn'), findsOneWidget);
    expect(find.text('Анги'), findsNothing);
    expect(currentUser(tester)?.emailVerified, isFalse);

    await tester.enterText(find.byType(TextField), '000000');
    await tester.pumpAndSettle();
    await tester.tap(buttonText('Баталгаажуулах'));
    await tester.pumpAndSettle();
    expect(
      find.text('Код буруу эсвэл хугацаа нь дууссан байна.'),
      findsOneWidget,
    );
    expect(find.text('Анги'), findsNothing);

    await tester.enterText(find.byType(TextField), '123456');
    await tester.pumpAndSettle();
    await tester.tap(buttonText('Баталгаажуулах'));
    await tester.pumpAndSettle();

    expect(api.calls, ['register', 'verify 000000', 'verify 123456']);
    expect(currentUser(tester)?.emailVerified, isTrue);
    expect(find.text('Анги'), findsOneWidget);
    expect(find.text('Имэйлээ баталгаажуул'), findsNothing);
  });

  testWidgets('a new code can be asked for after a minute', (tester) async {
    final api = FakeAccountApi(verified: false);
    await finishOnboarding(tester, FakeGateway(), api: api);

    await tester.tap(find.text('Нэвтрэх'));
    await tester.pumpAndSettle();

    expect(find.text('Имэйлээ баталгаажуул'), findsOneWidget);
    expect(find.text('Шинэ код авах'), findsNothing);

    await tester.pump(const Duration(seconds: 61));
    await tester.tap(find.text('Шинэ код авах'));
    await tester.pumpAndSettle();

    expect(api.calls, ['login', 'resend']);
    expect(find.text('Шинэ код илгээлээ.'), findsOneWidget);
    expect(find.text('Шинэ код авах'), findsNothing);
  });

  testWidgets('signing out of the code screen returns to guest mode', (
    tester,
  ) async {
    final gateway = FakeGateway();
    await finishOnboarding(
      tester,
      gateway,
      api: FakeAccountApi(verified: false),
    );

    await tester.tap(find.text('Нэвтрэх'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Гарах'));
    await tester.pumpAndSettle();

    expect(gateway.signedOut, isTrue);
    expect(currentUser(tester), isNull);
    expect(find.text('Анги'), findsOneWidget);
  });

  testWidgets('logging in calls the login API, never register', (tester) async {
    final gateway = FakeGateway();
    final api = FakeAccountApi();
    await finishOnboarding(tester, gateway, api: api);

    await tester.tap(find.text('Нэвтрэх'));
    await tester.pumpAndSettle();

    expect(gateway.attempts, [false]);
    expect(api.calls, ['login']);
    expect(currentUser(tester)?.accountId, 'account-1');
    expect(find.text('Анги'), findsOneWidget);
  });

  testWidgets('an Auth0 user who never registered cannot log in', (
    tester,
  ) async {
    final gateway = FakeGateway();
    final api = FakeAccountApi(registered: false);
    await finishOnboarding(tester, gateway, api: api);

    await tester.tap(find.text('Нэвтрэх'));
    await tester.pumpAndSettle();

    expect(api.calls, ['login']);
    expect(gateway.forgotten, isTrue);
    expect(currentUser(tester), isNull);
    expect(find.text('Нэвтэрч чадсангүй. Дахин оролдоно уу.'), findsOneWidget);
    // Still on the sign-in step, where signing up or skipping remains possible.
    expect(find.text('Одоохондоо алгасах'), findsOneWidget);
  });

  testWidgets('the sign-in step can be skipped', (tester) async {
    final gateway = FakeGateway();
    await finishOnboarding(tester, gateway);

    await tester.tap(find.text('Одоохондоо алгасах'));
    await tester.pumpAndSettle();

    expect(gateway.attempts, isEmpty);
    expect(find.text('Анги'), findsOneWidget);
  });

  testWidgets('logging in from the profile shows the account', (tester) async {
    final gateway = FakeGateway();
    await openProfile(tester, gateway);

    await tapVisible(tester, find.text('Нэвтрэх'));

    expect(gateway.attempts, [false]);
    expect(find.text('Бат'), findsWidgets);
    expect(find.text('Нэвтэрсэн: bat@example.mn'), findsOneWidget);

    await tapVisible(tester, find.text('Гарах'));
    expect(gateway.signedOut, isTrue);
    expect(find.text('Бүртгүүлэх'), findsOneWidget);
  });

  testWidgets('closing the login page keeps the guest state quietly', (
    tester,
  ) async {
    await openProfile(tester, FakeGateway(cancel: true));

    await tapVisible(tester, find.text('Нэвтрэх'));

    expect(find.text('Нэвтэрч чадсангүй. Дахин оролдоно уу.'), findsNothing);
    expect(find.text('Нэвтрэх'), findsOneWidget);
  });

  testWidgets('without Auth0 config the buttons are disabled', (tester) async {
    await openProfile(tester, null);

    final logIn = find.text('Нэвтрэх');
    await tester.scrollUntilVisible(logIn, 200);

    expect(
      find.text('Энэ хувилбарт нэвтрэх тохиргоо хийгдээгүй байна.'),
      findsOneWidget,
    );
    for (final label in [logIn, find.text('Бүртгүүлэх')]) {
      final button = tester.widget<ButtonStyleButton>(
        find.ancestor(of: label, matching: find.bySubtype<ButtonStyleButton>()),
      );
      expect(button.onPressed, isNull);
    }
  });
}
