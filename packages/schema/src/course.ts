import { z } from "zod";

/** Text shown to the learner, in both app languages. */
export const LocalizedText = z.object({
  mn: z.string().min(1),
  en: z.string().min(1),
});
export type LocalizedText = z.infer<typeof LocalizedText>;

export const UnitId = z.string().regex(/^unit-[a-z0-9]+(-[a-z0-9]+)*$/);
export const LessonId = z.string().regex(/^lesson-[a-z0-9]+(-[a-z0-9]+)*$/);

/**
 * Pick the reading of one item. The right answer is the item's own reading,
 * so it is looked up from the item and not repeated here.
 */
export const ChoiceExercise = z.object({
  type: z.literal("choice"),
  itemId: z.string().min(1),
  options: z.array(z.string().min(1)).min(2).max(4),
});
export type ChoiceExercise = z.infer<typeof ChoiceExercise>;

/** Draw the item with a finger. */
export const TraceExercise = z.object({
  type: z.literal("trace"),
  itemId: z.string().min(1),
});
export type TraceExercise = z.infer<typeof TraceExercise>;

export const Exercise = z.discriminatedUnion("type", [
  ChoiceExercise,
  TraceExercise,
]);
export type Exercise = z.infer<typeof Exercise>;

export const Lesson = z.object({
  id: LessonId,
  unitId: UnitId,
  /** Order inside the unit, from 1. */
  position: z.number().int().positive(),
  title: LocalizedText,
  /** Items the learner meets for the first time here. Empty for a review lesson. */
  newItemIds: z.array(z.string().min(1)),
  exercises: z.array(Exercise).min(1),
});
export type Lesson = z.infer<typeof Lesson>;

export const Unit = z.object({
  id: UnitId,
  /** Order inside the course, from 1. */
  position: z.number().int().positive(),
  title: LocalizedText,
  /** The unit's lessons, in order. */
  lessonIds: z.array(LessonId).min(1),
});
export type Unit = z.infer<typeof Unit>;
