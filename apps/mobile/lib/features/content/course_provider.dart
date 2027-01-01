import 'dart:developer';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:nihongo/core/api_client.dart';
import 'package:nihongo/core/api_config.dart';
import 'package:nihongo/features/content/course.dart';

/// Reads the course from the backend's public content routes.
class ContentApi {
  const new(this._client);

  final ApiClient _client;

  Future<Course> course() async {
    final [kana, units, lessons, words] = await Future.wait([
      _client.getPublic('/v1/content/kana'),
      _client.getPublic('/v1/content/units'),
      _client.getPublic('/v1/content/lessons'),
      _client.getPublic('/v1/content/words'),
    ]);
    return Course.fromJson(
      kana: kana! as List<dynamic>,
      units: units! as List<dynamic>,
      lessons: lessons! as List<dynamic>,
      words: words! as List<dynamic>,
    );
  }
}

/// Null when the backend URL isn't configured for this build.
final contentApiProvider = Provider<ContentApi?>((ref) {
  if (!ApiConfig.isConfigured) return null;
  return ContentApi(
    ApiClient(baseUrl: ApiConfig.baseUrl, accessToken: () async => null),
  );
});

/// The course from the backend, loaded once per app start. Null when there is
/// no backend or it can't be reached; screens then show the bundled sample.
final courseProvider = FutureProvider<Course?>((ref) async {
  final api = ref.watch(contentApiProvider);
  if (api == null) return null;
  try {
    return await api.course();
  } on Object catch (error, stack) {
    log(
      'Course download failed',
      name: 'content',
      error: error,
      stackTrace: stack,
    );
    return null;
  }
});

/// Ids of the lessons finished since the app started. Kept in memory until
/// the local database and progress sync exist.
final completedLessonsProvider =
    NotifierProvider<CompletedLessons, Set<String>>(CompletedLessons.new);

class CompletedLessons extends Notifier<Set<String>> {
  @override
  Set<String> build() => const {};

  void add(String lessonId) => state = {...state, lessonId};
}
