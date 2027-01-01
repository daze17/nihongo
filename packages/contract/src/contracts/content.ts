import { oc } from "@orpc/contract";
import { Kana, Lesson, Unit, Word } from "@repo/schema";
import { z } from "zod";

import {
  ContentManifestResponseBody,
  LessonParams,
  ListLessonsQuery,
} from "@/schemas/dtos/content";

export const contentContract = {
  manifest: oc
    .route({
      method: "GET",
      path: "/v1/content/manifest",
      summary: "Current content version",
      tags: ["content"],
    })
    .output(ContentManifestResponseBody),
  kana: oc
    .route({
      method: "GET",
      path: "/v1/content/kana",
      summary: "All kana entries",
      tags: ["content"],
    })
    .output(z.array(Kana)),
  words: oc
    .route({
      method: "GET",
      path: "/v1/content/words",
      summary: "Words written in kana, for reading practice",
      tags: ["content"],
    })
    .output(z.array(Word)),

  units: oc
    .route({
      method: "GET",
      path: "/v1/content/units",
      summary: "All units, in course order",
      tags: ["content"],
    })
    .output(z.array(Unit)),

  lessons: oc
    .route({
      method: "GET",
      path: "/v1/content/lessons",
      summary:
        "Lessons with their exercises, in course order. The whole course, or one unit with `unitId`.",
      tags: ["content"],
    })
    .input(ListLessonsQuery)
    .output(z.array(Lesson)),

  lesson: oc
    .route({
      method: "GET",
      path: "/v1/content/lessons/{id}",
      summary: "One lesson with its exercises. 404 if there is no such lesson.",
      tags: ["content"],
    })
    .input(LessonParams)
    .output(Lesson),
};
