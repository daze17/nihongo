import { Lesson, Unit } from "@repo/schema";
import { describe, expect, it } from "vitest";
import { course, kana } from "./course";
import { lookAlikes } from "./look_alikes";
import { words } from "./words";

const { units, lessons } = course;
const kanaById = new Map(kana.map((k) => [k.id, k]));

describe("kana course", () => {
  it("has 10 units and 30 lessons that match the schemas", () => {
    expect(units).toHaveLength(10);
    expect(lessons).toHaveLength(30);
    expect(units.map((u) => u.position)).toEqual(units.map((_, i) => i + 1));
    for (const u of units) expect(Unit.safeParse(u).success).toBe(true);
    for (const l of lessons) expect(Lesson.safeParse(l).success).toBe(true);
  });

  it("units and lessons point at each other", () => {
    const lessonIds = lessons.map((l) => l.id);
    expect(new Set(lessonIds).size).toBe(lessonIds.length);
    expect(units.flatMap((u) => u.lessonIds)).toEqual(lessonIds);
    for (const u of units) {
      const own = lessons.filter((l) => l.unitId === u.id);
      expect(own.map((l) => l.id)).toEqual(u.lessonIds);
      expect(own.map((l) => l.position)).toEqual(own.map((_, i) => i + 1));
    }
  });

  it("teaches every kana exactly once, hiragana first", () => {
    const taught = lessons.flatMap((l) => l.newItemIds);
    expect(taught).toHaveLength(92);
    expect(taught).toEqual(kana.map((k) => k.id));
    expect(new Set(taught).size).toBe(92);
  });

  it("every kana exercise uses a known item", () => {
    for (const exercise of lessons.flatMap((l) => l.exercises)) {
      if (exercise.type === "word") continue;
      expect(kanaById.get(exercise.itemId), exercise.itemId).toBeDefined();
    }
  });

  /** Kana of the lesson's script taught up to and including that lesson. */
  const knownAt = (lessonIndex: number) => {
    const lesson = lessons[lessonIndex];
    const script = lesson?.id.split("-")[1];
    return lessons
      .slice(0, lessonIndex + 1)
      .filter((l) => l.id.split("-")[1] === script)
      .flatMap((l) => l.newItemIds);
  };

  it("every new character gets one intro, then a choice and a trace", () => {
    for (const lesson of lessons) {
      const kinds = lesson.exercises
        .filter((e) => e.type !== "word")
        .map((e) => `${e.type}:${"itemId" in e ? e.itemId : ""}`);
      if (lesson.newItemIds.length === 0) {
        expect(kinds.every((k) => k.startsWith("choice:"))).toBe(true);
        continue;
      }
      expect(kinds).toEqual(
        lesson.newItemIds.flatMap((id) => [
          `intro:${id}`,
          `choice:${id}`,
          `trace:${id}`,
        ]),
      );
    }
  });

  it("choices hold the answer once and only offer characters already taught", () => {
    lessons.forEach((lesson, index) => {
      const known = new Set(
        knownAt(index).map((id) => kanaById.get(id)?.romaji),
      );
      for (const exercise of lesson.exercises) {
        if (exercise.type !== "choice") continue;
        const item = kanaById.get(exercise.itemId);
        expect(exercise.options).toHaveLength(4);
        expect(new Set(exercise.options).size).toBe(4);
        expect(exercise.options).toContain(item?.romaji);
        for (const option of exercise.options) {
          expect(known.has(option), `${lesson.id} ${option}`).toBe(true);
        }
      }
    });
  });

  it("offers a look-alike as soon as it has been taught", () => {
    const optionsFor = (lessonId: string, itemId: string) =>
      lessons
        .find((l) => l.id === lessonId)
        ?.exercises.find((e) => e.type === "choice" && e.itemId === itemId);
    // さ is taught after き, so its choice offers "ki"; め is taught after ぬ, so it offers "nu".
    expect(optionsFor("lesson-hira-2-1", "hira-sa")).toMatchObject({
      options: expect.arrayContaining(["ki"]),
    });
    expect(optionsFor("lesson-hira-4-1", "hira-me")).toMatchObject({
      options: expect.arrayContaining(["nu"]),
    });
    expect(optionsFor("lesson-kata-2-2", "kata-tsu")).toMatchObject({
      options: expect.arrayContaining(["shi"]),
    });
    expect(lookAlikes("さ")).toEqual(["き", "ち"]);
  });

  it("words are read only after all their characters are taught", () => {
    const wordById = new Map(words.map((w) => [w.id, w]));
    let practised = 0;
    lessons.forEach((lesson, index) => {
      const known = new Set(knownAt(index));
      for (const exercise of lesson.exercises) {
        if (exercise.type !== "word") continue;
        practised += 1;
        const word = wordById.get(exercise.wordId);
        expect(word, exercise.wordId).toBeDefined();
        for (const id of word?.itemIds ?? []) {
          expect(known.has(id), `${lesson.id} ${word?.kana}`).toBe(true);
        }
        expect(exercise.options).toContain(word?.romaji);
        expect(new Set(exercise.options).size).toBe(exercise.options.length);
      }
    });
    expect(practised).toBeGreaterThan(60);
    const first = lessons[0]?.exercises.filter((e) => e.type === "word");
    expect(first?.map((e) => e.wordId)).toEqual([
      "word-hira-ai",
      "word-hira-ie",
      "word-hira-ue",
    ]);
  });
});
