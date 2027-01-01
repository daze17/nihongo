import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { contentManifest, createDb } from "@repo/db";
import request from "supertest";

import { createTestApp } from "./setup_app";
import { TEST_DATABASE_URL } from "./constants";

// Runs against the docker-compose Postgres, database `nihongo_test` (see global_setup.ts).
describe("API (e2e)", () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });

  afterAll(async () => {
    await app?.close();
  });

  it("GET /health reports the database up", async () => {
    const res = await request(app.getHttpServer()).get("/health").expect(200);
    expect(res.body.info.database.status).toBe("up");
  });

  it("GET /v1/content/manifest returns the seeded version", async () => {
    const res = await request(app.getHttpServer())
      .get("/v1/content/manifest")
      .expect(200);
    expect(res.body).toMatchObject({
      version: 4,
      counts: { kana: 92, words: 118, units: 10, lessons: 30 },
    });
  });

  it("GET /v1/content/kana returns schema-shaped rows", async () => {
    const res = await request(app.getHttpServer())
      .get("/v1/content/kana")
      .expect(200);
    expect(res.body[0]).toMatchObject({
      id: "hira-a",
      char: "あ",
      script: "hiragana",
    });
  });

  it("GET /v1/content/words returns words, and kana carry mnemonics", async () => {
    const words = await request(app.getHttpServer())
      .get("/v1/content/words")
      .expect(200);
    expect(words.body).toHaveLength(118);
    expect(words.body).toContainEqual({
      id: "word-hira-neko",
      kana: "ねこ",
      romaji: "neko",
      meaning: { mn: "муур", en: "cat" },
      itemIds: ["hira-ne", "hira-ko"],
    });

    const kana = await request(app.getHttpServer())
      .get("/v1/content/kana")
      .expect(200);
    expect(kana.body[0].mnemonic.mn.length).toBeGreaterThan(5);
  });

  it("GET /v1/content/units returns the units in course order", async () => {
    const res = await request(app.getHttpServer())
      .get("/v1/content/units")
      .expect(200);
    expect(res.body.map((u: { id: string }) => u.id)).toEqual([
      "unit-hira-1",
      "unit-hira-2",
      "unit-hira-3",
      "unit-hira-4",
      "unit-hira-5",
      "unit-kata-1",
      "unit-kata-2",
      "unit-kata-3",
      "unit-kata-4",
      "unit-kata-5",
    ]);
    expect(res.body[0].lessonIds).toEqual([
      "lesson-hira-1-1",
      "lesson-hira-1-2",
      "lesson-hira-1-3",
    ]);
  });

  it("GET /v1/content/lessons returns the course, or one unit", async () => {
    const all = await request(app.getHttpServer())
      .get("/v1/content/lessons")
      .expect(200);
    expect(all.body).toHaveLength(30);
    expect(all.body[0].id).toBe("lesson-hira-1-1");
    expect(all.body[14].id).toBe("lesson-hira-5-3");
    expect(all.body[15].id).toBe("lesson-kata-1-1");
    expect(all.body[29].id).toBe("lesson-kata-5-3");

    const unit = await request(app.getHttpServer())
      .get("/v1/content/lessons?unitId=unit-hira-2")
      .expect(200);
    expect(unit.body.map((l: { id: string }) => l.id)).toEqual([
      "lesson-hira-2-1",
      "lesson-hira-2-2",
      "lesson-hira-2-3",
    ]);

    const none = await request(app.getHttpServer())
      .get("/v1/content/lessons?unitId=unit-nope")
      .expect(200);
    expect(none.body).toEqual([]);
  });

  it("GET /v1/content/lessons/{id} returns one lesson, 404 when unknown", async () => {
    const res = await request(app.getHttpServer())
      .get("/v1/content/lessons/lesson-hira-1-1")
      .expect(200);
    expect(res.body).toMatchObject({
      unitId: "unit-hira-1",
      newItemIds: ["hira-a", "hira-i", "hira-u", "hira-e", "hira-o"],
    });
    expect(res.body.exercises.slice(0, 3)).toMatchObject([
      { type: "intro", itemId: "hira-a" },
      { type: "choice", itemId: "hira-a" },
      { type: "trace", itemId: "hira-a" },
    ]);
    expect(res.body.exercises.at(-1)).toMatchObject({
      type: "word",
      wordId: "word-hira-ue",
    });

    const missing = await request(app.getHttpServer())
      .get("/v1/content/lessons/lesson-nope")
      .expect(404);
    expect(missing.body).toMatchObject({ detail: "No such lesson" });
  });

  it("GET /openapi.json is generated from the oRPC contract", async () => {
    const res = await request(app.getHttpServer())
      .get("/openapi.json")
      .expect(200);
    expect(Object.keys(res.body.paths)).toEqual(
      expect.arrayContaining([
        "/v1/content/manifest",
        "/v1/content/kana",
        "/v1/content/units",
        "/v1/content/words",
        "/v1/content/lessons",
        "/v1/content/lessons/{id}",
        "/v1/me",
      ]),
    );
  });

  it("GET /docs serves the API reference in dev", async () => {
    const res = await request(app.getHttpServer()).get("/docs").expect(200);
    expect(res.text).toContain('data-url="/openapi.json"');
  });

  it("unknown routes return problem+json", async () => {
    const res = await request(app.getHttpServer())
      .get("/v1/does-not-exist")
      .expect(404);
    expect(res.headers["content-type"]).toMatch(/application\/problem\+json/);
    expect(res.body).toMatchObject({ status: 404, title: "Not Found" });
  });

  // Keep last: removes the manifest row from the test database.
  it("oRPC errors are returned as problem+json", async () => {
    const { db, close } = createDb(TEST_DATABASE_URL, { max: 1 });
    await db.delete(contentManifest);
    await close();
    const res = await request(app.getHttpServer())
      .get("/v1/content/manifest")
      .expect(404);
    expect(res.headers["content-type"]).toMatch(/application\/problem\+json/);
    expect(res.body).toMatchObject({
      status: 404,
      title: "Not Found",
      code: "NOT_FOUND",
      detail: "Content has not been published yet",
      instance: "/v1/content/manifest",
    });
  });
});
