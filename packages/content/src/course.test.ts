import { Lesson, Unit } from "@repo/schema";
import { describe, expect, it } from "vitest";
import { course, kana } from "./course";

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

  it("every exercise uses a known item, and every choice holds its answer once", () => {
    for (const exercise of lessons.flatMap((l) => l.exercises)) {
      const item = kanaById.get(exercise.itemId);
      expect(item).toBeDefined();
      if (exercise.type !== "choice") continue;
      expect(exercise.options).toHaveLength(4);
      expect(new Set(exercise.options).size).toBe(4);
      expect(exercise.options).toContain(item?.romaji);
    }
  });
});
