import 'dart:developer';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_tts/flutter_tts.dart';

/// Says Japanese text aloud.
abstract interface class Speaker {
  /// Whether this phone can speak Japanese at all.
  Future<bool> available();

  /// Says [text]. Does nothing when there is no Japanese voice.
  Future<void> speak(String text);
}

/// The phone's own text-to-speech voice. Recorded audio replaces it later.
class TtsSpeaker implements Speaker {
  final FlutterTts _tts = FlutterTts();
  Future<bool>? _ready;

  @override
  Future<bool> available() => _ready ??= _setUp();

  Future<bool> _setUp() async {
    try {
      final ok = await _tts.isLanguageAvailable('ja-JP');
      if (ok != true) return false;
      await _tts.setLanguage('ja-JP');
      // Slower than normal speech, for a learner.
      await _tts.setSpeechRate(0.4);
      return true;
    } on Object catch (error) {
      // No speech engine on this device, or none in a test.
      log('No Japanese voice: $error', name: 'speaker');
      return false;
    }
  }

  @override
  Future<void> speak(String text) async {
    if (!await available()) return;
    try {
      await _tts.stop();
      await _tts.speak(text);
    } on Object catch (error) {
      log('Speaking failed: $error', name: 'speaker');
    }
  }
}

final speakerProvider = Provider<Speaker>((ref) => TtsSpeaker());

/// Whether to show the "play sound" buttons.
final canSpeakProvider = FutureProvider<bool>(
  (ref) => ref.watch(speakerProvider).available(),
);
