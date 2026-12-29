import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:nihongo/app/router.dart';
import 'package:nihongo/app/theme.dart';
import 'package:nihongo/core/l10n.dart';
import 'package:nihongo/core/widgets.dart';
import 'package:nihongo/features/auth/auth_controller.dart';

/// Last onboarding step: sign up or log in to keep progress, or skip and
/// stay a guest.
class SignInScreen extends ConsumerWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = context.l10n;
    final auth = ref.watch(authProvider);
    final busy = auth.isLoading;

    // Covers a fresh sign-in and a stored session that finishes restoring late.
    ref.listen(authProvider, (_, next) {
      if (next.value != null) context.go(Routes.home);
    });

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        body: SafeArea(
          top: false,
          child: Column(
            children: [
              Expanded(
                child: ListView(
                  padding: EdgeInsets.zero,
                  children: [
                    Container(
                      padding: EdgeInsets.fromLTRB(
                        24,
                        MediaQuery.paddingOf(context).top + 16,
                        24,
                        28,
                      ),
                      decoration: const BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [AppColors.sky, Color(0xFF5D86FF)],
                        ),
                        borderRadius: BorderRadius.vertical(
                          bottom: Radius.circular(36),
                        ),
                      ),
                      child: Column(
                        children: [
                          Image.asset(
                            'assets/brand/png/wordmark-white.png',
                            height: 26,
                            semanticLabel: 'Nihongo',
                          ),
                          const SizedBox(height: 18),
                          const Daruma(size: 140, bob: true),
                          const SizedBox(height: 12),
                          Text(
                            l10n.signInTitle,
                            textAlign: TextAlign.center,
                            style: context.heading(24, color: AppColors.white),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            l10n.signInBody,
                            textAlign: TextAlign.center,
                            style: context.body(
                              14,
                              color: const Color(0xFFDFE6FF),
                              height: 1.4,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
                child: Column(
                  children: [
                    if (auth.hasError) ...[
                      Semantics(
                        liveRegion: true,
                        child: Text(
                          l10n.signInFailed,
                          textAlign: TextAlign.center,
                          style: context.body(13, color: AppColors.sunDeep),
                        ),
                      ),
                      const SizedBox(height: 10),
                    ],
                    ChunkyButton(
                      label: l10n.signUp,
                      icon: Icons.person_add_alt_1_outlined,
                      onPressed: busy
                          ? null
                          : () => ref.read(authProvider.notifier).signUp(),
                    ),
                    const SizedBox(height: 10),
                    OutlinedButton(
                      onPressed: busy
                          ? null
                          : () => ref.read(authProvider.notifier).signIn(),
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size.fromHeight(48),
                        foregroundColor: AppColors.ink,
                        side: const BorderSide(color: AppColors.line, width: 2),
                        shape: const RoundedRectangleBorder(
                          borderRadius: AppRadii.button,
                        ),
                      ),
                      child: Text(
                        l10n.logIn,
                        style: context.body(14, weight: FontWeight.w800),
                      ),
                    ),
                    TextButton(
                      onPressed: busy ? null : () => context.go(Routes.home),
                      child: Text(
                        l10n.skipForNow,
                        style: context.body(
                          14,
                          weight: FontWeight.w800,
                          color: AppColors.sky,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
