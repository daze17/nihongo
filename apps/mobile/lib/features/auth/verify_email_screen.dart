import 'dart:async';
import 'dart:developer';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nihongo/app/theme.dart';
import 'package:nihongo/core/api_client.dart';
import 'package:nihongo/core/l10n.dart';
import 'package:nihongo/core/widgets.dart';
import 'package:nihongo/features/auth/auth_controller.dart';

/// Where a signed-in user with an unverified email is kept: they type the
/// 6-digit code the backend emailed, ask for a new one, or sign out. The
/// router leaves this screen by itself once the email is verified.
class VerifyEmailScreen extends ConsumerStatefulWidget {
  const new({super.key});

  @override
  ConsumerState<VerifyEmailScreen> createState() => _VerifyEmailScreenState();
}

enum _Notice { wrongCode, tooMany, failed, resent }

class _VerifyEmailScreenState extends ConsumerState<VerifyEmailScreen> {
  static const _codeLength = 6;

  /// The backend sends a code at sign-up and allows a new one a minute later.
  static const _resendWaitSeconds = 60;

  final _code = TextEditingController();
  bool _busy = false;
  _Notice? _notice;

  /// Seconds until a new code may be asked for, counted down by [_ticker].
  int _secondsLeft = _resendWaitSeconds;
  Timer? _ticker;

  @override
  void initState() {
    super.initState();
    _ticker = Timer.periodic(const Duration(seconds: 1), (_) {
      if (_secondsLeft > 0) setState(() => _secondsLeft -= 1);
    });
  }

  @override
  void dispose() {
    _ticker?.cancel();
    _code.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      _busy = true;
      _notice = null;
    });
    try {
      await ref.read(authProvider.notifier).verifyEmail(_code.text);
    } on ApiException catch (error) {
      _show(switch (error.statusCode) {
        400 => _Notice.wrongCode,
        429 => _Notice.tooMany,
        _ => _Notice.failed,
      });
    } on Object catch (error, stack) {
      log('Verify failed', name: 'auth', error: error, stackTrace: stack);
      _show(_Notice.failed);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _resend() async {
    setState(() {
      _busy = true;
      _notice = null;
    });
    try {
      final next = await ref.read(authProvider.notifier).resendEmailCode();
      if (!mounted) return;
      setState(() {
        _secondsLeft = next == null
            ? _resendWaitSeconds
            : next
                  .difference(DateTime.now())
                  .inSeconds
                  .clamp(0, _resendWaitSeconds);
        _notice = _Notice.resent;
        _code.clear();
      });
    } on ApiException catch (error) {
      // 429: a code went out less than a minute ago, so wait the minute out.
      if (error.statusCode == 429 && mounted) {
        setState(() => _secondsLeft = _resendWaitSeconds);
      } else {
        _show(_Notice.failed);
      }
    } on Object catch (error, stack) {
      log('Resend failed', name: 'auth', error: error, stackTrace: stack);
      _show(_Notice.failed);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  void _show(_Notice notice) {
    if (mounted) setState(() => _notice = notice);
  }

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final email = ref.watch(authProvider).value?.email ?? '';
    final notice = switch (_notice) {
      null => null,
      _Notice.wrongCode => l10n.verifyEmailWrongCode,
      _Notice.tooMany => l10n.verifyEmailTooMany,
      _Notice.failed => l10n.verifyEmailFailed,
      _Notice.resent => l10n.verifyEmailResent,
    };

    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 32, 20, 16),
          children: [
            const Center(child: Daruma(size: 110)),
            const SizedBox(height: 20),
            Text(
              l10n.verifyEmailTitle,
              textAlign: TextAlign.center,
              style: context.heading(24),
            ),
            const SizedBox(height: 8),
            Text(
              l10n.verifyEmailBody(email),
              textAlign: TextAlign.center,
              style: context.body(14, color: AppColors.ink2, height: 1.4),
            ),
            const SizedBox(height: 24),
            TextField(
              controller: _code,
              enabled: !_busy,
              autofocus: true,
              keyboardType: TextInputType.number,
              textInputAction: TextInputAction.done,
              autofillHints: const [AutofillHints.oneTimeCode],
              inputFormatters: [
                FilteringTextInputFormatter.digitsOnly,
                LengthLimitingTextInputFormatter(_codeLength),
              ],
              textAlign: TextAlign.center,
              style: context.heading(28).copyWith(letterSpacing: 8),
              decoration: InputDecoration(
                labelText: l10n.verifyEmailCodeLabel,
                floatingLabelAlignment: FloatingLabelAlignment.center,
                border: const OutlineInputBorder(borderRadius: AppRadii.button),
              ),
              onChanged: (_) => setState(() {}),
              onSubmitted: (_) {
                if (_code.text.length == _codeLength) unawaited(_submit());
              },
            ),
            if (notice != null) ...[
              const SizedBox(height: 10),
              Semantics(
                liveRegion: true,
                child: Text(
                  notice,
                  textAlign: TextAlign.center,
                  style: context.body(
                    13,
                    color: _notice == _Notice.resent
                        ? AppColors.ink2
                        : AppColors.sunDeep,
                  ),
                ),
              ),
            ],
            const SizedBox(height: 16),
            ChunkyButton(
              label: l10n.verifyEmailSubmit,
              onPressed: _busy || _code.text.length != _codeLength
                  ? null
                  : _submit,
            ),
            const SizedBox(height: 10),
            if (_secondsLeft > 0)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 14),
                child: Text(
                  l10n.verifyEmailResendIn(_secondsLeft),
                  textAlign: TextAlign.center,
                  style: context.body(13, color: AppColors.ink2),
                ),
              )
            else
              TextButton(
                onPressed: _busy ? null : _resend,
                child: Text(
                  l10n.verifyEmailResend,
                  style: context.body(
                    14,
                    weight: FontWeight.w800,
                    color: AppColors.sky,
                  ),
                ),
              ),
            TextButton(
              onPressed: _busy
                  ? null
                  : () => ref.read(authProvider.notifier).signOut(),
              child: Text(
                l10n.signOut,
                style: context.body(
                  14,
                  weight: FontWeight.w800,
                  color: AppColors.ink2,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
