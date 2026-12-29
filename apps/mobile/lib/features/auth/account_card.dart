import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nihongo/app/theme.dart';
import 'package:nihongo/core/l10n.dart';
import 'package:nihongo/core/widgets.dart';
import 'package:nihongo/features/auth/auth_controller.dart';

/// Sign-up and log-in buttons for guests, or the account and a sign-out button.
class AccountCard extends ConsumerWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = context.l10n;
    final configured = ref.watch(accountApiProvider) != null;
    final auth = ref.watch(authProvider);
    final user = auth.value;
    final busy = auth.isLoading;

    return AppCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Eyebrow(l10n.accountEyebrow),
          const SizedBox(height: 10),
          if (user != null) ...[
            Text(
              user.name ?? user.email ?? user.id,
              style: context.heading(16),
            ),
            if (user.email != null) ...[
              const SizedBox(height: 2),
              Text(
                l10n.signedInAs(user.email!),
                style: context.body(
                  13,
                  weight: FontWeight.w600,
                  color: AppColors.ink2,
                ),
              ),
            ],
            const SizedBox(height: 12),
            OutlinedButton(
              onPressed: busy
                  ? null
                  : () => ref.read(authProvider.notifier).signOut(),
              style: OutlinedButton.styleFrom(
                minimumSize: const Size.fromHeight(48),
                foregroundColor: AppColors.ink,
                side: const BorderSide(color: AppColors.ink, width: 2),
                shape: const RoundedRectangleBorder(
                  borderRadius: AppRadii.button,
                ),
              ),
              child: Text(
                l10n.signOut,
                style: context.body(14, weight: FontWeight.w800),
              ),
            ),
          ] else ...[
            Text(l10n.signInTitle, style: context.heading(16)),
            const SizedBox(height: 4),
            Text(
              configured ? l10n.signInBody : l10n.signInUnavailable,
              style: context.body(
                13,
                weight: FontWeight.w600,
                color: AppColors.ink2,
              ),
            ),
            if (auth.hasError) ...[
              const SizedBox(height: 8),
              Semantics(
                liveRegion: true,
                child: Text(
                  l10n.signInFailed,
                  style: context.body(13, color: AppColors.sunDeep),
                ),
              ),
            ],
            const SizedBox(height: 12),
            _SignInButton(
              icon: Icons.person_add_alt_1_outlined,
              label: l10n.signUp,
              onPressed: configured && !busy
                  ? () => ref.read(authProvider.notifier).signUp()
                  : null,
            ),
            const SizedBox(height: 8),
            _SignInButton(
              icon: Icons.login_rounded,
              label: l10n.logIn,
              onPressed: configured && !busy
                  ? () => ref.read(authProvider.notifier).signIn()
                  : null,
            ),
          ],
        ],
      ),
    );
  }
}

class _SignInButton extends StatelessWidget {
  const new({required this.icon, required this.label, required this.onPressed});

  final IconData icon;
  final String label;
  final VoidCallback? onPressed;

  @override
  Widget build(BuildContext context) {
    return OutlinedButton.icon(
      onPressed: onPressed,
      icon: Icon(icon, size: 24),
      label: Text(label, style: context.body(14, weight: FontWeight.w800)),
      style: OutlinedButton.styleFrom(
        minimumSize: const Size.fromHeight(48),
        alignment: Alignment.centerLeft,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        backgroundColor: AppColors.card,
        foregroundColor: AppColors.ink,
        side: const BorderSide(color: AppColors.line, width: 2),
        shape: const RoundedRectangleBorder(borderRadius: AppRadii.button),
      ),
    );
  }
}
