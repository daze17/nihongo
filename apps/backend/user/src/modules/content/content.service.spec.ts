import { ORPCError } from "@orpc/nest";

import type { ContentRepository } from "./content.repository";
import { ContentService } from "./content.service";

const fakeRepository = (overrides: Partial<ContentRepository> = {}) =>
  ({
    findManifest: async () => ({
      version: 2,
      publishedAt: new Date("2026-10-24T00:00:00Z"),
    }),
    countKana: async () => 46,
    countWords: async () => 118,
    countUnits: async () => 5,
    countLessons: async () => 15,
    listKanaPayloads: async () => [],
    ...overrides,
  }) as ContentRepository;

describe("ContentService", () => {
  it("builds the manifest from repository rows", async () => {
    const service = new ContentService(fakeRepository());
    await expect(service.manifest()).resolves.toEqual({
      version: 2,
      publishedAt: "2026-10-24T00:00:00.000Z",
      counts: { kana: 46, words: 118, units: 5, lessons: 15 },
    });
  });

  it("throws NOT_FOUND when nothing is published", async () => {
    const service = new ContentService(
      fakeRepository({ findManifest: async () => undefined }),
    );
    await expect(service.manifest()).rejects.toBeInstanceOf(ORPCError);
    await expect(service.manifest()).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });

  it("lists one unit's lessons when asked for a unit", async () => {
    const listLessonPayloads = jest.fn(async () => [{ id: "lesson-hira-1-1" }]);
    const service = new ContentService(fakeRepository({ listLessonPayloads }));

    await expect(service.listLessons("unit-hira-1")).resolves.toEqual([
      { id: "lesson-hira-1-1" },
    ]);
    expect(listLessonPayloads).toHaveBeenCalledWith("unit-hira-1");
  });

  it("returns one lesson, and NOT_FOUND for an unknown id", async () => {
    const findLessonPayload = async (id: string) =>
      id === "lesson-hira-1-1" ? { id } : undefined;
    const service = new ContentService(fakeRepository({ findLessonPayload }));

    await expect(service.lesson("lesson-hira-1-1")).resolves.toEqual({
      id: "lesson-hira-1-1",
    });
    await expect(service.lesson("lesson-nope")).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
  });
});
