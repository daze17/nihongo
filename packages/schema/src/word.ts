import { z } from "zod";

import { LocalizedText } from "./text";

export const WordId = z.string().regex(/^word-(hira|kata)-[a-z]+$/);

/** A word written only in kana, used for reading practice. */
export const Word = z.object({
  id: WordId,
  /** The word as written, e.g. ねこ. */
  kana: z.string().min(2),
  romaji: z.string().min(2),
  meaning: LocalizedText,
  /** The kana items it is written with, in order. */
  itemIds: z.array(z.string().min(1)).min(2),
});
export type Word = z.infer<typeof Word>;
