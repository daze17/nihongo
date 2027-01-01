import { call } from "@orpc/server";

import { ContentController } from "./content.controller";
import type { ContentService } from "./content.service";

const lesson = {
  id: "lesson-hira-1-1",
  unitId: "unit-hira-1",
  position: 1,
  title: { mn: "Шинэ үсэг · あ", en: "New · a" },
  newItemIds: ["hira-a"],
  exercises: [{ type: "trace" as const, itemId: "hira-a" }],
};

const fakeService = (overrides: Partial<ContentService> = {}) =>
  ({
    manifest: async () => ({
      version: 3,
      publishedAt: "2026-10-24T00:00:00.000Z",
      counts: { kana: 5, words: 1, units: 1, lessons: 1 },
    }),
    listKana: async () => [
      { id: "hira-a", char: "あ", romaji: "a", script: "hiragana", row: "a" },
    ],
    ...overrides,
  }) as ContentService;

describe("ContentController (contract)", () => {
  it("returns the manifest", async () => {
    const controller = new ContentController(fakeService());
    await expect(
      call(controller.router().manifest, undefined),
    ).resolves.toMatchObject({ version: 3 });
  });

  it("rejects output that breaks the contract", async () => {
    const controller = new ContentController(
      fakeService({ listKana: async () => [{ id: "bad" }] as never }),
    );
    await expect(
      call(controller.router().kana, undefined),
    ).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
  });

  it("passes the unit filter and the lesson id to the service", async () => {
    const listLessons = jest.fn(async () => [lesson]);
    const one = jest.fn(async () => lesson);
    const router = new ContentController(
      fakeService({ listLessons, lesson: one }),
    ).router();

    await expect(
      call(router.lessons, { unitId: "unit-hira-1" }),
    ).resolves.toEqual([lesson]);
    expect(listLessons).toHaveBeenCalledWith("unit-hira-1");

    await expect(call(router.lesson, { id: lesson.id })).resolves.toEqual(
      lesson,
    );
    expect(one).toHaveBeenCalledWith(lesson.id);
  });

  it("returns words, and rejects one that breaks the contract", async () => {
    const word = {
      id: "word-hira-neko",
      kana: "ねこ",
      romaji: "neko",
      meaning: { mn: "муур", en: "cat" },
      itemIds: ["hira-ne", "hira-ko"],
    };
    const good = new ContentController(
      fakeService({ listWords: async () => [word] }),
    );
    await expect(call(good.router().words, undefined)).resolves.toEqual([word]);

    const bad = new ContentController(
      fakeService({ listWords: async () => [{ ...word, id: "neko" }] }),
    );
    await expect(call(bad.router().words, undefined)).rejects.toMatchObject({
      code: "INTERNAL_SERVER_ERROR",
    });
  });

  it("rejects a lesson that breaks the contract", async () => {
    const controller = new ContentController(
      fakeService({
        lesson: async () => ({ ...lesson, exercises: [] }) as never,
      }),
    );
    await expect(
      call(controller.router().lesson, { id: lesson.id }),
    ).rejects.toMatchObject({ code: "INTERNAL_SERVER_ERROR" });
  });
});
