import { Injectable } from "@nestjs/common";
import { ORPCError } from "@orpc/nest";
import type { ContentManifestResponseBody } from "@repo/contract";
import type { Kana, Lesson, Unit, Word } from "@repo/schema";

import { ContentRepository } from "./content.repository";

/** Business rules for content. Talks to ContentRepository, never to the database directly. */
@Injectable()
export class ContentService {
  constructor(private readonly contentRepository: ContentRepository) {}

  async manifest(): Promise<ContentManifestResponseBody> {
    const row = await this.contentRepository.findManifest();
    if (!row) {
      throw new ORPCError("NOT_FOUND", {
        message: "Content has not been published yet",
      });
    }
    const [kana, words, units, lessons] = await Promise.all([
      this.contentRepository.countKana(),
      this.contentRepository.countWords(),
      this.contentRepository.countUnits(),
      this.contentRepository.countLessons(),
    ]);
    return {
      version: row.version,
      publishedAt: row.publishedAt.toISOString(),
      counts: { kana, words, units, lessons },
    };
  }

  async listKana(): Promise<Kana[]> {
    // Payloads are validated by the seed on write and by the contract on output.
    return (await this.contentRepository.listKanaPayloads()) as Kana[];
  }

  async listWords(): Promise<Word[]> {
    return (await this.contentRepository.listWordPayloads()) as Word[];
  }

  async listUnits(): Promise<Unit[]> {
    return (await this.contentRepository.listUnitPayloads()) as Unit[];
  }

  /** The whole course, or one unit's lessons. An unknown unit has none. */
  async listLessons(unitId?: string): Promise<Lesson[]> {
    return (await this.contentRepository.listLessonPayloads(
      unitId,
    )) as Lesson[];
  }

  async lesson(id: string): Promise<Lesson> {
    const payload = await this.contentRepository.findLessonPayload(id);
    if (payload === undefined) {
      throw new ORPCError("NOT_FOUND", { message: "No such lesson" });
    }
    return payload as Lesson;
  }
}
