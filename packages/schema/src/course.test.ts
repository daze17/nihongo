import { describe, expect, it } from "vitest";
import { Exercise, Lesson, Unit } from "./course";
import { Kana } from "./kana";
import { Word } from "./word";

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

  it("accepts intro and word exercises", () => {
    expect(
      Exercise.safeParse({ type: "intro", itemId: "hira-a" }).success,
    ).toBe(true);
    const word = {
      type: "word",
      wordId: "word-hira-neko",
      options: ["neko", "inu"],
    };
    expect(Exercise.parse(word)).toEqual(word);
    expect(Exercise.safeParse({ ...word, wordId: "neko" }).success).toBe(false);
  });

  it("accepts a word and a kana with a mnemonic", () => {
    const word = {
      id: "word-hira-neko",
      kana: "ねこ",
      romaji: "neko",
      meaning: { mn: "муур", en: "cat" },
      itemIds: ["hira-ne", "hira-ko"],
    };
    expect(Word.parse(word)).toEqual(word);
    expect(Word.safeParse({ ...word, itemIds: ["hira-ne"] }).success).toBe(
      false,
    );

    const kana = {
      id: "hira-a",
      char: "あ",
      romaji: "a",
      script: "hiragana",
      row: "a",
      mnemonic: { mn: "а", en: "a" },
    };
    expect(Kana.parse(kana)).toEqual(kana);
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
