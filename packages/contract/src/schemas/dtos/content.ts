import { z } from "zod";

export const ContentManifestResponseBody = z.object({
  /** Bumped every time content is published. The app re-downloads when it changes. */
  version: z.number().int().positive(),
  publishedAt: z.iso.datetime(),
  counts: z.object({
    kana: z.number().int().nonnegative(),
    words: z.number().int().nonnegative(),
    units: z.number().int().nonnegative(),
    lessons: z.number().int().nonnegative(),
  }),
});
export type ContentManifestResponseBody = z.infer<
  typeof ContentManifestResponseBody
>;

export const ListLessonsQuery = z.object({
  /** Only this unit's lessons. Leave out to get the whole course. */
  unitId: z.string().optional(),
});
export type ListLessonsQuery = z.infer<typeof ListLessonsQuery>;

export const LessonParams = z.object({ id: z.string() });
export type LessonParams = z.infer<typeof LessonParams>;
