import { Inject, Injectable } from "@nestjs/common";
import {
  contentManifest,
  count,
  eq,
  kana,
  lessons,
  units,
  vocab,
} from "@repo/db";

import { databaseProviderToken } from "@/common/constants/provider_tokens.constants";
import type {
  Database,
  DbExecutor,
} from "@/modules/database/database.providers";

export interface ManifestRow {
  version: number;
  publishedAt: Date;
}

/**
 * The only place content tables are queried. Returns plain rows; no HTTP or oRPC concerns.
 * Every method takes an optional executor so it can join a caller's transaction.
 */
@Injectable()
export class ContentRepository {
  constructor(@Inject(databaseProviderToken) private readonly db: Database) {}

  async findManifest(
    db: DbExecutor = this.db,
  ): Promise<ManifestRow | undefined> {
    return db.query.contentManifest.findFirst({
      columns: { version: true, publishedAt: true },
      where: eq(contentManifest.id, 1),
    });
  }

  /** A count is an aggregate, which the query API cannot express. */
  async countKana(db: DbExecutor = this.db): Promise<number> {
    const [row] = await db.select({ n: count() }).from(kana);
    return row?.n ?? 0;
  }

  async listKanaPayloads(db: DbExecutor = this.db): Promise<unknown[]> {
    const rows = await db.query.kana.findMany({
      columns: { payload: true },
      orderBy: kana.id,
    });
    return rows.map((row) => row.payload);
  }

  async countWords(db: DbExecutor = this.db): Promise<number> {
    const [row] = await db.select({ n: count() }).from(vocab);
    return row?.n ?? 0;
  }

  async listWordPayloads(db: DbExecutor = this.db): Promise<unknown[]> {
    const rows = await db.query.vocab.findMany({
      columns: { payload: true },
      orderBy: vocab.id,
    });
    return rows.map((row) => row.payload);
  }

  async countUnits(db: DbExecutor = this.db): Promise<number> {
    const [row] = await db.select({ n: count() }).from(units);
    return row?.n ?? 0;
  }

  async countLessons(db: DbExecutor = this.db): Promise<number> {
    const [row] = await db.select({ n: count() }).from(lessons);
    return row?.n ?? 0;
  }

  /** Units in course order. */
  async listUnitPayloads(db: DbExecutor = this.db): Promise<unknown[]> {
    const rows = await db.query.units.findMany({
      columns: { payload: true },
      orderBy: units.position,
    });
    return rows.map((row) => row.payload);
  }

  /** Lessons in the order of their unit; of one unit when `unitId` is given. */
  async listLessonPayloads(
    unitId?: string,
    db: DbExecutor = this.db,
  ): Promise<unknown[]> {
    const rows = await db.query.lessons.findMany({
      columns: { unitId: true, payload: true },
      where: unitId === undefined ? undefined : eq(lessons.unitId, unitId),
      orderBy: lessons.position,
    });
    if (unitId !== undefined) return rows.map((row) => row.payload);

    // Course order: by the unit's position, then the lesson's own.
    const unitRows = await db.query.units.findMany({
      columns: { id: true },
      orderBy: units.position,
    });
    return unitRows.flatMap((unit) =>
      rows.filter((row) => row.unitId === unit.id).map((row) => row.payload),
    );
  }

  async findLessonPayload(
    id: string,
    db: DbExecutor = this.db,
  ): Promise<unknown | undefined> {
    const row = await db.query.lessons.findFirst({
      columns: { payload: true },
      where: eq(lessons.id, id),
    });
    return row?.payload;
  }
}
