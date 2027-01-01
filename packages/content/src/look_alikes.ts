/**
 * Characters learners mix up, grouped. A character can sit in several groups.
 * Choice exercises offer these as wrong answers once they have been taught.
 */
const groups = [
  // Hiragana
  "さきち",
  "ぬめ",
  "ねれわ",
  "はほま",
  "けは",
  "るろ",
  "いり",
  "あお",
  "こに",
  "たな",
  "くへ",
  "しつ",
  // Katakana
  "シツ",
  "ソン",
  "クケタ",
  "ウワフ",
  "コユヨ",
  "スヌ",
  "ナメ",
  "チテ",
  "ルレ",
  "アマ",
];

/** The characters confused with `char`, closest groups first. */
export const lookAlikes = (char: string): string[] => [
  ...new Set(
    groups
      .filter((group) => group.includes(char))
      .flatMap((group) => [...group])
      .filter((other) => other !== char),
  ),
];
