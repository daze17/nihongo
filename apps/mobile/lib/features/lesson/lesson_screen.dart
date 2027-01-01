import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:nihongo/app/router.dart';
import 'package:nihongo/core/l10n.dart';
import 'package:nihongo/core/sample_data.dart';
import 'package:nihongo/core/widgets.dart';
import 'package:nihongo/features/content/course_provider.dart';
import 'package:nihongo/features/lesson/choice_exercise_view.dart';
import 'package:nihongo/features/lesson/intro_exercise_view.dart';
import 'package:nihongo/features/lesson/lesson_controller.dart';
import 'package:nihongo/features/lesson/trace_exercise_view.dart';

class LessonScreen extends ConsumerWidget {
  const new({required this.lessonId, super.key});

  final String lessonId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // The lesson's exercises come from the course, so wait for it.
    if (ref.watch(courseProvider).isLoading) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    final provider = lessonControllerProvider(lessonId);
    final state = ref.watch(provider);
    final controller = ref.read(provider.notifier);
    final l10n = context.l10n;
    final lang = Localizations.localeOf(context).languageCode;

    void onDone({required bool correct}) {
      controller.answer(correct: correct);
      if (ref.read(provider).isFinished) {
        ref.read(completedLessonsProvider.notifier).add(lessonId);
        context.pushReplacement(
          Routes.lessonComplete(lessonId),
          extra: controller.result(),
        );
      }
    }

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(6, 8, 16, 0),
              child: LessonTopBar(
                progress: state.progress,
                hearts: state.hearts,
                onClose: () =>
                    context.canPop() ? context.pop() : context.go(Routes.home),
              ),
            ),
            Expanded(
              child: state.isFinished
                  ? const SizedBox.shrink()
                  : switch (state.current) {
                      final IntroExercise e => IntroExerciseView(
                        key: ValueKey(state.index),
                        exercise: e,
                        onDone: controller.advance,
                      ),
                      final ChoiceExercise e => ChoiceExerciseView(
                        key: ValueKey(state.index),
                        glyph: e.kana.char,
                        answer: e.kana.romaji,
                        options: e.options,
                        question: l10n.choiceQuestion,
                        combo: state.combo,
                        onDone: onDone,
                      ),
                      final WordExercise e => ChoiceExerciseView(
                        key: ValueKey(state.index),
                        glyph: e.word.kana,
                        answer: e.word.romaji,
                        options: e.options,
                        question: l10n.wordQuestion,
                        meaning: e.word.meaning.of(lang),
                        combo: state.combo,
                        onDone: onDone,
                      ),
                      final TraceExercise e => TraceExerciseView(
                        key: ValueKey(state.index),
                        exercise: e,
                        onDone: () => onDone(correct: true),
                      ),
                    },
            ),
          ],
        ),
      ),
    );
  }
}
