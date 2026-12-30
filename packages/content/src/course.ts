import type { Exercise, Kana, Lesson, Unit } from "@repo/schema";

import { hiragana } from "./hiragana";
import { katakana } from "./katakana";

/** Each unit teaches two lessons of new rows, then reviews them. */
const unitRows: [string[], string[]][] = [
  [["a"], ["ka"]],
  [["sa"], ["ta"]],
  [["na"], ["ha"]],
  [["ma"], ["ya"]],
  [["ra"], ["wa", "n"]],
];

const OPTION_COUNT = 4;

/**
 * A choice between the item's reading and readings of other items in the same
 * unit. Nothing is random, so the course is the same on every build.
 */
const choice = (item: Kana, pool: Kana[]): Exercise => {
  const at = pool.indexOf(item);
  const others = pool
    .slice(at + 1)
    .concat(pool.slice(0, at))
    .map((k) => k.romaji)
    .slice(0, OPTION_COUNT - 1);
  const options = [...others];
  options.splice(at % OPTION_COUNT, 0, item.romaji);
  return { type: "choice", itemId: item.id, options };
};

const chars = (items: Kana[]) => items.map((k) => k.char).join(" ");
const readings = (items: Kana[]) => items.map((k) => k.romaji).join(", ");

interface Script {
  /** Used in ids: `unit-hira-1`, `lesson-kata-2-3`. */
  key: string;
  name: { mn: string; en: string };
  kana: Kana[];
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

  unitRows.forEach((groups, unitIndex) => {
    const n = unitIndex + 1;
    const unitId = `unit-${script.key}-${n}`;
    const parts = groups.map((rows) =>
      script.kana.filter((k) => rows.includes(k.row)),
    );
    const pool = parts.flat();

    const unitLessons: Lesson[] = parts.map((items, i) => ({
      id: `lesson-${script.key}-${n}-${i + 1}`,
      unitId,
      position: i + 1,
      title: {
        mn: `Шинэ үсэг · ${chars(items)}`,
        en: `New · ${readings(items)}`,
      },
      newItemIds: items.map((k) => k.id),
      exercises: items.flatMap((item): Exercise[] => [
        choice(item, pool),
        { type: "trace", itemId: item.id },
      ]),
    }));
    unitLessons.push({
      id: `lesson-${script.key}-${n}-${parts.length + 1}`,
      unitId,
      position: parts.length + 1,
      title: {
        mn: `Давтлага · ${script.name.mn} ${n}`,
        en: `Review · ${script.name.en} ${n}`,
      },
      newItemIds: [],
      exercises: pool.map((item) => choice(item, pool)),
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
  firstPosition: 1,
});

/** All basic katakana in five units, after the hiragana. */
export const katakanaCourse = buildCourse({
  key: "kata",
  name: { mn: "Катакана", en: "Katakana" },
  kana: katakana,
  firstPosition: hiraganaCourse.units.length + 1,
});

/** Every kana item the course teaches. */
export const kana: Kana[] = [...hiragana, ...katakana];

/** The whole course, in order: hiragana, then katakana. */
export const course: Course = {
  units: [...hiraganaCourse.units, ...katakanaCourse.units],
  lessons: [...hiraganaCourse.lessons, ...katakanaCourse.lessons],
};
