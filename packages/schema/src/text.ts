import { z } from "zod";

/** Text shown to the learner, in both app languages. */
export const LocalizedText = z.object({
  mn: z.string().min(1),
  en: z.string().min(1),
});
export type LocalizedText = z.infer<typeof LocalizedText>;
