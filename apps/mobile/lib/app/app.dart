import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:nihongo/app/locale.dart';
import 'package:nihongo/app/router.dart';
import 'package:nihongo/app/theme.dart';
import 'package:nihongo/core/l10n.dart';
import 'package:nihongo/features/auth/auth_controller.dart';

final routerProvider = Provider<GoRouter>((ref) {
  // Signed in but the email isn't verified yet: the router keeps the user on
  // the code screen.
  final mustVerifyEmail = ValueNotifier<bool>(false);
  ref.listen(
    authProvider,
    (_, next) => mustVerifyEmail.value = next.value?.emailVerified == false,
    fireImmediately: true,
  );
  final router = buildRouter(mustVerifyEmail: mustVerifyEmail);
  ref
    ..onDispose(router.dispose)
    ..onDispose(mustVerifyEmail.dispose);
  return router;
});

class NihongoApp extends ConsumerWidget {
  const new({super.key, this.fonts});

  /// Defaults to Google Fonts; tests pass [AppFonts.system].
  final AppFonts? fonts;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return MaterialApp.router(
      onGenerateTitle: (context) => context.l10n.appTitle,
      debugShowCheckedModeBanner: false,
      theme: buildAppTheme(fonts: fonts ?? AppFonts.google()),
      locale: ref.watch(localeProvider),
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      routerConfig: ref.watch(routerProvider),
    );
  }
}
