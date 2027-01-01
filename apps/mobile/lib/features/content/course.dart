import 'package:nihongo/core/sample_data.dart';

/// One sitting of exercises, as `GET /v1/content/lessons` returns it.
class CourseLesson {
  const new({
    required this.id,
    required this.unitId,
    required this.position,
    required this.title,
    required this.newItems,
    required this.exercises,
  });

  final String id;
  final String unitId;

  /// Order inside the unit, from 1.
  final int position;
  final Localized title;

  /// Kana met for the first time here. Empty for a review lesson.
  final List<Kana> newItems;
  final List<Exercise> exercises;

  /// Shown on the lesson card and the reward stamp.
  String get glyph => newItems.isNotEmpty
      ? newItems.first.char
      : exercises.isEmpty
      ? ''
      : exercises.first.kana.char;
}

/// A chapter of the course: one station on the line.
class CourseUnit {
  const new({
    required this.id,
    required this.position,
    required this.title,
    required this.lessons,
  });

  final String id;

  /// Order inside the course, from 1.
  final int position;
  final Localized title;

  /// The unit's lessons, in order.
  final List<CourseLesson> lessons;

  List<Kana> get newItems => [for (final l in lessons) ...l.newItems];
}

/// The whole course from the backend, units in order.
class Course {
  new(this.units)
    : _lessons = {
        for (final unit in units)
          for (final lesson in unit.lessons) lesson.id: lesson,
      };

  /// Builds the course from the content answers: `/v1/content/kana`,
  /// `/v1/content/units`, `/v1/content/lessons` and `/v1/content/words`.
  /// Throws [FormatException] when they don't fit together.
  factory fromJson({
    required List<dynamic> kana,
    required List<dynamic> units,
    required List<dynamic> lessons,
    List<dynamic> words = const [],
  }) {
    Localized text(Object? json) {
      final map = json! as Map<String, dynamic>;
      return Localized(map['mn'] as String, map['en'] as String);
    }

    final items = <String, Kana>{
      for (final k in kana.cast<Map<String, dynamic>>())
        k['id'] as String: Kana(
          k['char'] as String,
          k['romaji'] as String,
          mnemonic: k['mnemonic'] == null ? null : text(k['mnemonic']),
        ),
    };
    Kana item(Object? id) =>
        items[id] ?? (throw FormatException('Unknown content item: $id'));
    // Each word with the kana item of its first character.
    final wordsById = <String, (Word, Kana)>{
      for (final w in words.cast<Map<String, dynamic>>())
        w['id'] as String: (
          Word(
            kana: w['kana'] as String,
            romaji: w['romaji'] as String,
            meaning: text(w['meaning']),
          ),
          item((w['itemIds'] as List<dynamic>).first),
        ),
    };
    (Word, Kana) word(Object? id) =>
        wordsById[id] ?? (throw FormatException('Unknown word: $id'));

    final byId = <String, CourseLesson>{};
    for (final l in lessons.cast<Map<String, dynamic>>()) {
      final id = l['id'] as String;
      byId[id] = CourseLesson(
        id: id,
        unitId: l['unitId'] as String,
        position: l['position'] as int,
        title: text(l['title']),
        newItems: [for (final i in l['newItemIds'] as List<dynamic>) item(i)],
        exercises: [
          for (final e
              in (l['exercises'] as List<dynamic>).cast<Map<String, dynamic>>())
            // An exercise type this version doesn't know is left out.
            if (e['type'] == 'intro')
              IntroExercise(item(e['itemId']))
            else if (e['type'] == 'word')
              WordExercise(
                word(e['wordId']).$2,
                word(e['wordId']).$1,
                (e['options'] as List<dynamic>).cast<String>(),
              )
            else if (e['type'] == 'choice')
              ChoiceExercise(
                item(e['itemId']),
                (e['options'] as List<dynamic>).cast<String>(),
              )
            else if (e['type'] == 'trace')
              TraceExercise(item(e['itemId'])),
        ],
      );
    }

    final parsed = [
      for (final u in units.cast<Map<String, dynamic>>())
        CourseUnit(
          id: u['id'] as String,
          position: u['position'] as int,
          title: text(u['title']),
          lessons: [
            for (final id in u['lessonIds'] as List<dynamic>)
              byId[id] ?? (throw FormatException('Unknown lesson: $id')),
          ],
        ),
    ]..sort((a, b) => a.position.compareTo(b.position));
    return Course(parsed);
  }

  final List<CourseUnit> units;
  final Map<String, CourseLesson> _lessons;

  int get lessonCount => _lessons.length;

  CourseLesson? lesson(String id) => _lessons[id];

  CourseUnit? unitOf(CourseLesson lesson) {
    for (final unit in units) {
      if (unit.id == lesson.unitId) return unit;
    }
    return null;
  }

  /// The first lesson not in [completed], in course order. Null when the
  /// course is finished.
  CourseLesson? next(Set<String> completed) {
    for (final unit in units) {
      for (final lesson in unit.lessons) {
        if (!completed.contains(lesson.id)) return lesson;
      }
    }
    return null;
  }
}
