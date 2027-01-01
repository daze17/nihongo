import { course, kana as kanaItems, words } from "@repo/content";
import { sql } from "drizzle-orm";
import { createDb } from "./client";
import { contentManifest, kana, lessons, units, vocab } from "./schema/index";

/** Bump whenever the seeded content changes, so apps download it again. */
const CONTENT_VERSION = 4;

/** Upserts bundled content. Idempotent: safe to run on every deploy. */
export async function seed(databaseUrl: string) {
  const { db, close } = createDb(databaseUrl, { max: 1 });
  try {
    await db.transaction(async (tx) => {
      for (const k of kanaItems) {
        await tx
          .insert(kana)
          .values({ id: k.id, script: k.script, payload: k })
          .onConflictDoUpdate({
            target: kana.id,
            set: { payload: k, script: k.script },
          });
      }
      for (const w of words) {
        // Every course word so far is N5.
        await tx
          .insert(vocab)
          .values({ id: w.id, jlpt: 5, payload: w })
          .onConflictDoUpdate({ target: vocab.id, set: { payload: w } });
      }
      for (const u of course.units) {
        await tx
          .insert(units)
          .values({ id: u.id, position: u.position, payload: u })
          .onConflictDoUpdate({
            target: units.id,
            set: { payload: u, position: u.position },
          });
      }
      for (const l of course.lessons) {
        const columns = { unitId: l.unitId, position: l.position, payload: l };
        await tx
          .insert(lessons)
          .values({ id: l.id, ...columns })
          .onConflictDoUpdate({ target: lessons.id, set: columns });
      }
      await tx
        .insert(contentManifest)
        .values({ id: 1, version: CONTENT_VERSION })
        .onConflictDoUpdate({
          target: contentManifest.id,
          set: { version: CONTENT_VERSION, publishedAt: sql`now()` },
        });
    });
    return {
      kana: kanaItems.length,
      words: words.length,
      units: course.units.length,
      lessons: course.lessons.length,
    };
  } finally {
    await close();
  }
}
