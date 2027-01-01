import type { Exercise, Kana, Lesson, Unit, Word } from "@repo/schema";

import { hiragana } from "./hiragana";
import { katakana } from "./katakana";
import { lookAlikes } from "./look_alikes";
import { hiraganaWords, katakanaWords } from "./words";

/** Each unit teaches two lessons of new rows, then reviews them. */
const unitRows: [string[], string[]][] = [
  [["a"], ["ka"]],
  [["sa"], ["ta"]],
  [["na"], ["ha"]],
  [["ma"], ["ya"]],
  [["ra"], ["wa", "n"]],
];

const OPTION_COUNT = 4;
const WORDS_PER_LESSON = 3;
const WORDS_PER_REVIEW = 5;

/** `items` in order, starting after position `at` and wrapping around. */
const after = <T>(items: T[], at: number): T[] =>
  items.slice(at + 1).concat(items.slice(0, Math.max(at, 0)));

/**
 * A choice between the item's reading and three others: first the characters
 * it is confused with, then others from the unit. Only characters in `known`
 * (already taught) are offered. Nothing is random, so the course is the same
 * on every build.
 */
const choice = (item: Kana, unit: Kana[], known: Kana[]): Exercise => {
  const alike = lookAlikes(item.char);
  const candidates = [
    ...known.filter((k) => alike.includes(k.char)),
    ...after(unit, unit.indexOf(item)).filter((k) => known.includes(k)),
    ...known.toReversed(),
  ];
  const others = [
    ...new Set(
      candidates.map((k) => k.romaji).filter((r) => r !== item.romaji),
    ),
  ].slice(0, OPTION_COUNT - 1);
  const options = [...others];
  options.splice(known.indexOf(item) % OPTION_COUNT, 0, item.romaji);
  return { type: "choice", itemId: item.id, options };
};

/**
 * Read `word` and pick its romaji among other readable words, closest in
 * length first. Null when there is nothing to choose between yet.
 */
const wordExercise = (word: Word, readable: Word[]): Exercise | null => {
  const at = readable.indexOf(word);
  const others = after(readable, at)
    .toSorted(
      (x, y) =>
        Math.abs(x.kana.length - word.kana.length) -
        Math.abs(y.kana.length - word.kana.length),
    )
    .map((w) => w.romaji)
    .filter((r, i, all) => r !== word.romaji && all.indexOf(r) === i)
    .slice(0, OPTION_COUNT - 1);
  if (others.length === 0) return null;
  const options = [...others];
  options.splice(at % (others.length + 1), 0, word.romaji);
  return { type: "word", wordId: word.id, options };
};

const chars = (items: Kana[]) => items.map((k) => k.char).join(" ");
const readings = (items: Kana[]) => items.map((k) => k.romaji).join(", ");

interface Script {
  /** Used in ids: `unit-hira-1`, `lesson-kata-2-3`. */
  key: string;
  name: { mn: string; en: string };
  kana: Kana[];
  words: Word[];
  /** Position of the script's first unit in the whole course. */
  firstPosition: number;
}

interface Course {
  units: Unit[];
  lessons: Lesson[];
}

function buildCourse(script: Script): Course {
  const units: Unit[] = [];
  const lessons: Lesson[] = [];
  const ids = script.kana.map((k) => k.id);

  /** How many of the script's characters a word needs: it is readable once that many are taught. */
  const needs = new Map(
    script.words.map((w) => [
      w,
      Math.max(...w.itemIds.map((id) => ids.indexOf(id))) + 1,
    ]),
  );
  const used = new Set<Word>();

  /** Up to `count` word exercises from `from`, words not practised yet first. */
  const practice = (from: Word[], known: Kana[], count: number): Exercise[] => {
    const readable = script.words.filter(
      (w) => (needs.get(w) ?? 0) <= known.length,
    );
    const picked = from
      .toSorted((x, y) => Number(used.has(x)) - Number(used.has(y)))
      .slice(0, count);
    return picked.flatMap((word) => {
      const exercise = wordExercise(word, readable);
      if (exercise) used.add(word);
      return exercise ? [exercise] : [];
    });
  };

  unitRows.forEach((groups, unitIndex) => {
    const n = unitIndex + 1;
    const unitId = `unit-${script.key}-${n}`;
    const parts = groups.map((rows) =>
      script.kana.filter((k) => rows.includes(k.row)),
    );
    const pool = parts.flat();
    const unitStart = script.kana.indexOf(pool[0] as Kana);

    const unitLessons: Lesson[] = parts.map((items, i) => {
      const start = script.kana.indexOf(items[0] as Kana);
      // Everything taught up to the end of this lesson.
      const known = script.kana.slice(0, start + items.length);
      // Words that become readable with this lesson's characters.
      const fresh = script.words.filter((w) => {
        const need = needs.get(w) ?? 0;
        return need > start && need <= known.length;
      });
      return {
        id: `lesson-${script.key}-${n}-${i + 1}`,
        unitId,
        position: i + 1,
        title: {
          mn: `Шинэ үсэг · ${chars(items)}`,
          en: `New · ${readings(items)}`,
        },
        newItemIds: items.map((k) => k.id),
        exercises: [
          ...items.flatMap((item): Exercise[] => [
            { type: "intro", itemId: item.id },
            choice(item, pool, known),
            { type: "trace", itemId: item.id },
          ]),
          ...practice(fresh, known, WORDS_PER_LESSON),
        ],
      };
    });
    const known = script.kana.slice(0, unitStart + pool.length);
    unitLessons.push({
      id: `lesson-${script.key}-${n}-${parts.length + 1}`,
      unitId,
      position: parts.length + 1,
      title: {
        mn: `Давтлага · ${script.name.mn} ${n}`,
        en: `Review · ${script.name.en} ${n}`,
      },
      newItemIds: [],
      exercises: [
        ...pool.map((item) => choice(item, pool, known)),
        ...practice(
          script.words.filter(
            (w) =>
              (needs.get(w) ?? 0) > unitStart &&
              (needs.get(w) ?? 0) <= known.length,
          ),
          known,
          WORDS_PER_REVIEW,
        ),
      ],
    });

    const first = parts.map((items) => items[0]?.char ?? "").join(" ");
    units.push({
      id: unitId,
      position: script.firstPosition + unitIndex,
      title: {
        mn: `${script.name.mn} ${n} · ${first}`,
        en: `${script.name.en} ${n} · ${first}`,
      },
      lessonIds: unitLessons.map((l) => l.id),
    });
    lessons.push(...unitLessons);
  });

  return { units, lessons };
}

/** All basic hiragana in five units. */
export const hiraganaCourse = buildCourse({
  key: "hira",
  name: { mn: "Хирагана", en: "Hiragana" },
  kana: hiragana,
  words: hiraganaWords,
  firstPosition: 1,
});

/** All basic katakana in five units, after the hiragana. */
export const katakanaCourse = buildCourse({
  key: "kata",
  name: { mn: "Катакана", en: "Katakana" },
  kana: katakana,
  words: katakanaWords,
  firstPosition: hiraganaCourse.units.length + 1,
});

/** Every kana item the course teaches. */
export const kana: Kana[] = [...hiragana, ...katakana];

/** The whole course, in order: hiragana, then katakana. */
export const course: Course = {
  units: [...hiraganaCourse.units, ...katakanaCourse.units],
  lessons: [...hiraganaCourse.lessons, ...katakanaCourse.lessons],
};
