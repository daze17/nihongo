import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nihongo/app/theme.dart';
import 'package:nihongo/core/l10n.dart';
import 'package:nihongo/core/sample_data.dart';
import 'package:nihongo/core/speaker.dart';
import 'package:nihongo/core/widgets.dart';

/// Meets a new character: how it looks, how it sounds, and a line to
/// remember it by. Nothing to answer.
class IntroExerciseView extends ConsumerStatefulWidget {
  const new({required this.exercise, required this.onDone, super.key});

  final IntroExercise exercise;
  final VoidCallback onDone;

  @override
  ConsumerState<IntroExerciseView> createState() => _IntroExerciseViewState();
}

class _IntroExerciseViewState extends ConsumerState<IntroExerciseView> {
  @override
  void initState() {
    super.initState();
    _speak();
  }

  void _speak() =>
      ref.read(speakerProvider).speak(widget.exercise.kana.char).ignore();

  @override
  Widget build(BuildContext context) {
    final l10n = context.l10n;
    final lang = Localizations.localeOf(context).languageCode;
    final kana = widget.exercise.kana;
    final canSpeak = ref.watch(canSpeakProvider).value ?? false;
    return Column(
      children: [
        Expanded(
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 16),
            children: [
              Eyebrow(l10n.newKanaEyebrow),
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.symmetric(vertical: 28),
                decoration: const BoxDecoration(
                  color: AppColors.card,
                  borderRadius: AppRadii.card,
                  boxShadow: AppShadows.card,
                ),
                child: Column(
                  children: [
                    Text(kana.char, style: context.japanese(120)),
                    const SizedBox(height: 4),
                    Text(
                      kana.romaji,
                      style: context.display(28, color: AppColors.sky),
                    ),
                    if (canSpeak) ...[
                      const SizedBox(height: 12),
                      IconButton.filled(
                        onPressed: _speak,
                        tooltip: l10n.playSound,
                        style: IconButton.styleFrom(
                          backgroundColor: AppColors.sky,
                          foregroundColor: AppColors.white,
                        ),
                        icon: const Icon(Icons.volume_up_rounded),
                      ),
                    ],
                  ],
                ),
              ),
              if (kana.mnemonic != null) ...[
                const SizedBox(height: 18),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Daruma(size: 48),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        kana.mnemonic!.of(lang),
                        style: context.body(16, height: 1.4),
                      ),
                    ),
                  ],
                ),
              ],
            ],
          ),
        ),
        Padding(
          padding: EdgeInsets.fromLTRB(
            16,
            8,
            16,
            12 + MediaQuery.paddingOf(context).bottom,
          ),
          child: ChunkyButton(
            label: l10n.continueLabel,
            onPressed: widget.onDone,
          ),
        ),
      ],
    );
  }
}
