import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:nihongo/app/app.dart';
import 'package:nihongo/app/theme.dart';
import 'package:nihongo/core/api_client.dart';
import 'package:nihongo/core/sample_data.dart';
import 'package:nihongo/core/speaker.dart';
import 'package:nihongo/features/content/course.dart';
import 'package:nihongo/features/content/course_provider.dart';
import 'package:nihongo/features/lesson/lesson_controller.dart';

import 'helpers.dart';

const _kana = [
  {'id': 'hira-a', 'char': 'あ', 'romaji': 'a', 'script': 'hiragana'},
  {'id': 'hira-i', 'char': 'い', 'romaji': 'i', 'script': 'hiragana'},
  {'id': 'hira-ka', 'char': 'か', 'romaji': 'ka', 'script': 'hiragana'},
];

Map<String, Object?> _lesson(
  String id,
  String unitId,
  int position,
  String item,
) => {
  'id': id,
  'unitId': unitId,
  'position': position,
  'title': {'mn': 'Шинэ үсэг · $item', 'en': 'New · $item'},
  'newItemIds': [item],
  'exercises': [
    {
      'type': 'choice',
      'itemId': item,
      'options': ['a', 'i', 'ka'],
    },
    {'type': 'listen', 'itemId': item},
    {'type': 'trace', 'itemId': item},
  ],
};

// Units and lessons arrive out of order on purpose.
final List<Map<String, Object>> _units = [
  {
    'id': 'unit-hira-2',
    'position': 2,
    'title': {'mn': 'Хирагана 2', 'en': 'Hiragana 2'},
    'lessonIds': ['lesson-hira-2-1'],
  },
  {
    'id': 'unit-hira-1',
    'position': 1,
    'title': {'mn': 'Хирагана 1', 'en': 'Hiragana 1'},
    'lessonIds': ['lesson-hira-1-1', 'lesson-hira-1-2'],
  },
];

final List<Map<String, Object?>> _lessons = [
  _lesson('lesson-hira-2-1', 'unit-hira-2', 1, 'hira-ka'),
  _lesson('lesson-hira-1-2', 'unit-hira-1', 2, 'hira-i'),
  _lesson('lesson-hira-1-1', 'unit-hira-1', 1, 'hira-a'),
];

Course _course() =>
    Course.fromJson(kana: _kana, units: _units, lessons: _lessons);

/// Remembers what it was asked to say.
class FakeSpeaker implements Speaker {
  final List<String> said = [];

  @override
  Future<bool> available() async => true;

  @override
  Future<void> speak(String text) async => said.add(text);
}

/// One lesson with the newer shapes: an intro, a choice, then a word.
Course _richCourse() => Course.fromJson(
  kana: const [
    {
      'id': 'hira-ne',
      'char': 'ね',
      'romaji': 'ne',
      'mnemonic': {'mn': 'Сүүлээ гогцоолсон муур', 'en': 'A cat with a tail'},
    },
    {'id': 'hira-ko', 'char': 'こ', 'romaji': 'ko'},
  ],
  words: const [
    {
      'id': 'word-hira-neko',
      'kana': 'ねこ',
      'romaji': 'neko',
      'meaning': {'mn': 'муур', 'en': 'cat'},
      'itemIds': ['hira-ne', 'hira-ko'],
    },
  ],
  units: const [
    {
      'id': 'unit-hira-1',
      'position': 1,
      'title': {'mn': 'Хирагана 1', 'en': 'Hiragana 1'},
      'lessonIds': ['lesson-hira-1-1'],
    },
  ],
  lessons: const [
    {
      'id': 'lesson-hira-1-1',
      'unitId': 'unit-hira-1',
      'position': 1,
      'title': {'mn': 'Шинэ үсэг · ね', 'en': 'New · ne'},
      'newItemIds': ['hira-ne'],
      'exercises': [
        {'type': 'intro', 'itemId': 'hira-ne'},
        {
          'type': 'choice',
          'itemId': 'hira-ne',
          'options': ['ko', 'ne'],
        },
        {
          'type': 'word',
          'wordId': 'word-hira-neko',
          'options': ['neko', 'koko'],
        },
      ],
    },
  ],
);

void main() {
  test('parses mnemonics, intro cards and word exercises', () {
    final lesson = _richCourse().lesson('lesson-hira-1-1')!;

    final intro = lesson.exercises[0] as IntroExercise;
    expect(intro.kana.mnemonic?.of('en'), 'A cat with a tail');
    final word = lesson.exercises[2] as WordExercise;
    expect(word.word.kana, 'ねこ');
    expect(word.word.meaning.of('mn'), 'муур');
    expect(word.options, ['neko', 'koko']);
    expect(word.kana.char, 'ね');

    expect(
      () => Course.fromJson(
        kana: const [],
        units: const [],
        lessons: const [
          {
            'id': 'l',
            'unitId': 'u',
            'position': 1,
            'title': {'mn': 'a', 'en': 'a'},
            'newItemIds': <String>[],
            'exercises': [
              {'type': 'word', 'wordId': 'word-hira-x', 'options': <String>[]},
            ],
          },
        ],
      ),
      throwsFormatException,
    );
  });

  test('an intro card is passed without changing the score', () {
    final container = ProviderContainer.test(
      overrides: [courseProvider.overrideWithValue(AsyncData(_richCourse()))],
    );
    final provider = lessonControllerProvider('lesson-hira-1-1');
    container.listen(provider, (_, _) {});

    container.read(provider.notifier).advance();

    final state = container.read(provider);
    expect(state.index, 1);
    expect(state.xp, 0);
    expect(state.combo, 0);
    expect(state.correct + state.mistakes, 0);
    expect(state.current, isA<ChoiceExercise>());
  });

  testWidgets('a lesson shows the mnemonic, reads a word and speaks', (
    tester,
  ) async {
    preparePhone(tester);
    final speaker = FakeSpeaker();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          courseProvider.overrideWithValue(AsyncData(_richCourse())),
          speakerProvider.overrideWithValue(speaker),
        ],
        child: NihongoApp(fonts: AppFonts.system()),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Надад ангийн код байна'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Шинэ үсэг · ね'));
    await tester.pumpAndSettle();

    // Intro: the character is said at once, and again from the button.
    expect(find.text('Сүүлээ гогцоолсон муур'), findsOneWidget);
    expect(find.text('ne'), findsOneWidget);
    expect(speaker.said, ['ね']);
    await tester.tap(find.byTooltip('Дуудлагыг сонсох'));
    expect(speaker.said, ['ね', 'ね']);
    await tester.tap(buttonText('Үргэлжлүүлэх'));
    await tester.pumpAndSettle();

    // Choice: answering says the character.
    await tester.tap(find.text('ne'));
    await tester.pump();
    await tester.tap(buttonText('Шалгах'));
    await tester.pumpAndSettle();
    expect(speaker.said.last, 'ね');
    await tester.tap(buttonText('Үргэлжлүүлэх'));
    await tester.pumpAndSettle();

    // Word: a wrong answer still says the word and shows what it means.
    expect(find.text('Энэ үгийг юу гэж уншдаг вэ?'), findsOneWidget);
    expect(find.text('ねこ'), findsOneWidget);
    expect(find.text('ねこ · муур'), findsNothing);
    await tester.tap(find.text('koko'));
    await tester.pump();
    await tester.tap(buttonText('Шалгах'));
    await tester.pumpAndSettle();
    expect(speaker.said.last, 'ねこ');
    expect(find.text('ねこ · муур'), findsOneWidget);
    expect(find.text('Буруу. Зөв хариулт: neko'), findsOneWidget);
  });

  test('builds units and lessons in course order', () {
    final course = _course();

    expect(course.units.map((u) => u.id), ['unit-hira-1', 'unit-hira-2']);
    expect(course.units.first.lessons.map((l) => l.id), [
      'lesson-hira-1-1',
      'lesson-hira-1-2',
    ]);
    expect(course.lessonCount, 3);

    final lesson = course.lesson('lesson-hira-1-1')!;
    expect(lesson.title.of('en'), 'New · hira-a');
    expect(lesson.glyph, 'あ');
    // The unknown "listen" exercise is left out.
    expect(lesson.exercises, hasLength(2));
    final choice = lesson.exercises.first as ChoiceExercise;
    expect(choice.kana.romaji, 'a');
    expect(choice.options, ['a', 'i', 'ka']);
    expect(lesson.exercises.last, isA<TraceExercise>());
  });

  test('next() walks the course and ends with null', () {
    final course = _course();

    expect(course.next({})?.id, 'lesson-hira-1-1');
    expect(course.next({'lesson-hira-1-1'})?.id, 'lesson-hira-1-2');
    expect(
      course.next({'lesson-hira-1-1', 'lesson-hira-1-2'})?.id,
      'lesson-hira-2-1',
    );
    expect(
      course.next({'lesson-hira-1-1', 'lesson-hira-1-2', 'lesson-hira-2-1'}),
      isNull,
    );
  });

  test('an exercise for an item that is not in the kana list is an error', () {
    expect(
      () => Course.fromJson(kana: const [], units: _units, lessons: _lessons),
      throwsFormatException,
    );
  });

  test('ContentApi reads the three public routes without a token', () async {
    final seen = <String>[];
    final api = ContentApi(
      ApiClient(
        baseUrl: 'http://api.test',
        accessToken: () async => null,
        client: MockClient((request) async {
          seen.add('${request.url.path} ${request.headers['Authorization']}');
          final body = switch (request.url.path) {
            '/v1/content/kana' => _kana,
            '/v1/content/units' => _units,
            '/v1/content/words' => const <Object>[],
            _ => _lessons,
          };
          return http.Response.bytes(utf8.encode(jsonEncode(body)), 200);
        }),
      ),
    );

    final course = await api.course();

    expect(seen..sort(), [
      '/v1/content/kana null',
      '/v1/content/lessons null',
      '/v1/content/units null',
      '/v1/content/words null',
    ]);
    expect(course.units, hasLength(2));
  });

  test('a lesson plays the course exercises, and the sample without one', () {
    final withCourse = ProviderContainer.test(
      overrides: [courseProvider.overrideWithValue(AsyncData(_course()))],
    );
    final provider = lessonControllerProvider('lesson-hira-1-2');
    withCourse.listen(provider, (_, _) {});
    expect(withCourse.read(provider).queue, hasLength(2));
    expect(withCourse.read(provider).current.kana.char, 'い');
    expect(withCourse.read(provider.notifier).result().label, 'HIRA · 1-2');

    final without = ProviderContainer.test();
    final sample = lessonControllerProvider('hira-a');
    without.listen(sample, (_, _) {});
    expect(
      without.read(sample).queue,
      hasLength(sampleLesson('hira-a').length),
    );
  });

  testWidgets('home and the line follow the course as lessons are finished', (
    tester,
  ) async {
    preparePhone(tester);
    late ProviderContainer container;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [courseProvider.overrideWithValue(AsyncData(_course()))],
        child: Consumer(
          builder: (context, ref, child) {
            container = ProviderScope.containerOf(context);
            return child!;
          },
          child: NihongoApp(fonts: AppFonts.system()),
        ),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Надад ангийн код байна'));
    await tester.pumpAndSettle();

    expect(find.text('Шинэ үсэг · hira-a'), findsOneWidget);

    await tester.tap(find.text('Суралцах'));
    await tester.pumpAndSettle();
    expect(find.text('Хирагана 1'), findsOneWidget);
    expect(find.text('Хирагана 2'), findsOneWidget);
    expect(find.text('0%'), findsOneWidget);
    expect(find.text('Одоо'), findsOneWidget);

    container.read(completedLessonsProvider.notifier)
      ..add('lesson-hira-1-1')
      ..add('lesson-hira-1-2');
    await tester.pumpAndSettle();
    expect(find.text('67%'), findsOneWidget);

    await tester.tap(find.text('Нүүр'));
    await tester.pumpAndSettle();
    expect(find.text('Шинэ үсэг · hira-ka'), findsOneWidget);
  });
}
