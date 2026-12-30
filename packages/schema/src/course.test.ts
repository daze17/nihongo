import { describe, expect, it } from "vitest";
import { Exercise, Lesson, Unit } from "./course";

const lesson = {
  id: "lesson-hira-1-1",
  unitId: "unit-hira-1",
  position: 1,
  title: { mn: "Хирагана · あ", en: "Hiragana · a" },
  newItemIds: ["hira-a"],
  exercises: [
    { type: "choice", itemId: "hira-a", options: ["a", "i"] },
    { type: "trace", itemId: "hira-a" },
  ],
};

describe("course schemas", () => {
  it("accepts a lesson with choice and trace exercises", () => {
    expect(Lesson.parse(lesson)).toEqual(lesson);
  });

  it("rejects an unknown exercise type", () => {
    expect(
      Exercise.safeParse({ type: "listen", itemId: "hira-a" }).success,
    ).toBe(false);
  });

  it("rejects a choice with one option and a lesson with no exercises", () => {
    expect(
      Exercise.safeParse({ type: "choice", itemId: "hira-a", options: ["a"] })
        .success,
    ).toBe(false);
    expect(Lesson.safeParse({ ...lesson, exercises: [] }).success).toBe(false);
  });

  it("checks unit and lesson ids", () => {
    const unit = {
      id: "unit-hira-1",
      position: 1,
      title: { mn: "Хирагана 1", en: "Hiragana 1" },
      lessonIds: ["lesson-hira-1-1"],
    };
    expect(Unit.parse(unit)).toEqual(unit);
    expect(Unit.safeParse({ ...unit, id: "hira-1" }).success).toBe(false);
    expect(
      Unit.safeParse({ ...unit, lessonIds: ["unit-hira-1"] }).success,
    ).toBe(false);
  });
});
