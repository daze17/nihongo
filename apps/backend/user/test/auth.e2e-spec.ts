import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { createDb, eq, users, userStats } from "@repo/db";
import { Redis } from "ioredis";
import request from "supertest";

import type { fakeAuth0 } from "./fake_auth0";
import type { fakeMailbox } from "./fake_mailbox";
import { createTestApp } from "./setup_app";
import { emailVerificationKey } from "@/modules/user/email_verification.store";

import { TEST_DATABASE_URL, TEST_REDIS_URL } from "./constants";

// Tokens are signed with a local key that replaces Auth0's published keys.
describe("Auth (e2e)", () => {
  let app: NestFastifyApplication;
  let auth0: Awaited<ReturnType<typeof fakeAuth0>>;
  let mailbox: ReturnType<typeof fakeMailbox>;
  const db = createDb(TEST_DATABASE_URL, { max: 1 });
  const redis = new Redis(TEST_REDIS_URL, { keyPrefix: "nihongo_test:" });

  beforeAll(async () => {
    ({ app, auth0, mailbox } = await createTestApp());
    await db.db.delete(users);
  });

  afterAll(async () => {
    await app?.close();
    await db.close();
    await redis.quit();
  });

  it("GET /v1/me without a token is a 401 problem", async () => {
    const res = await request(app.getHttpServer()).get("/v1/me").expect(401);
    expect(res.headers["content-type"]).toContain("application/problem+json");
    expect(res.headers["www-authenticate"]).toBe("Bearer");
    expect(res.body).toMatchObject({
      status: 401,
      detail: "Missing bearer token",
    });
  });

  it("GET /v1/me rejects a token for another audience", async () => {
    const token = await auth0.token("google-oauth2|1", {
      audience: "https://other",
    });
    await request(app.getHttpServer())
      .get("/v1/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(401);
  });

  it("public routes need no token", async () => {
    await request(app.getHttpServer()).get("/health/live").expect(200);
  });

  const call = (method: "get" | "post", path: string, token: string) => {
    const agent = request(app.getHttpServer());
    const pending = method === "get" ? agent.get(path) : agent.post(path);
    return pending.set("Authorization", `Bearer ${token}`);
  };

  const rowsFor = (sub: string) =>
    db.db.query.users.findMany({ where: eq(users.auth0Sub, sub) });

  const statsRowsFor = (userId: string) =>
    db.db.query.userStats.findMany({ where: eq(userStats.userId, userId) });

  const newStats = {
    totalXp: 0,
    currentStreak: 0,
    longestStreak: 0,
    hearts: 5,
    gems: 0,
  };

  it("a valid Auth0 user who never registered cannot log in", async () => {
    const token = await auth0.token("auth0|stranger", {
      profile: { email: "stranger@example.mn", email_verified: true },
    });

    const login = await call("post", "/v1/auth/login", token).expect(404);
    expect(login.body).toMatchObject({ status: 404, detail: "Not registered" });
    await call("get", "/v1/me", token).expect(404);

    expect(await rowsFor("auth0|stranger")).toHaveLength(0);
  });

  it("register creates the account once; login then refreshes the profile", async () => {
    // Google has checked the address, so this user needs no code.
    const first = await auth0.token("google-oauth2|42", {
      profile: { email: "bat@example.mn", email_verified: true, name: "Бат" },
    });
    const created = await call("post", "/v1/auth/register", first).expect(200);
    expect(created.body).toMatchObject({
      email: "bat@example.mn",
      emailVerified: true,
      name: "Бат",
      pictureUrl: null,
      stats: newStats,
    });
    expect(await statsRowsFor(created.body.id)).toHaveLength(1);

    // Registering again changes nothing and returns the same account.
    const again = await call("post", "/v1/auth/register", first).expect(200);
    expect(again.body.id).toBe(created.body.id);

    // A later token without email keeps the stored email and updates the name.
    const second = await auth0.token("google-oauth2|42", {
      profile: { name: "Бат-Эрдэнэ" },
    });
    const loggedIn = await call("post", "/v1/auth/login", second).expect(200);
    expect(loggedIn.body).toMatchObject({
      id: created.body.id,
      email: "bat@example.mn",
      name: "Бат-Эрдэнэ",
    });

    const me = await call("get", "/v1/me", second).expect(200);
    expect(me.body).toEqual(loggedIn.body);

    expect(me.body.stats).toEqual(newStats);

    expect(await rowsFor("google-oauth2|42")).toHaveLength(1);
    expect(await statsRowsFor(created.body.id)).toHaveLength(1);
  });

  it("stats are deleted with the account", async () => {
    const token = await auth0.token("google-oauth2|44", {
      profile: { email: "gone@example.mn", email_verified: true },
    });
    const created = await call("post", "/v1/auth/register", token).expect(200);
    await db.db.delete(users).where(eq(users.id, created.body.id));

    expect(await statsRowsFor(created.body.id)).toHaveLength(0);
    expect(await rowsFor("google-oauth2|44")).toHaveLength(0);
    expect(mailbox.to("bat@example.mn")).toHaveLength(0);
  });

  const verify = (token: string, code: string) =>
    call("post", "/v1/auth/email/verify", token).send({ code });

  it("an email and password user verifies with the emailed code", async () => {
    // Auth0's own flag is ignored for these users, even when it says true.
    const token = await auth0.token("auth0|7", {
      profile: { email: "saraa@example.mn", email_verified: true },
    });
    const created = await call("post", "/v1/auth/register", token)
      .set("Accept-Language", "en")
      .expect(200);
    expect(created.body.emailVerified).toBe(false);

    const code = await mailbox.codeFor("saraa@example.mn");
    expect(mailbox.to("saraa@example.mn")[0]).toMatchObject({
      subject: "Nihongo: your verification code",
    });

    // Registering or logging in again doesn't send a second code.
    await call("post", "/v1/auth/register", token).expect(200);
    const login = await call("post", "/v1/auth/login", token).expect(200);
    expect(login.body.emailVerified).toBe(false);

    const wrong = code === "000000" ? "000001" : "000000";
    const refused = await verify(token, wrong).expect(400);
    expect(refused.body).toMatchObject({ detail: "Wrong code" });
    await verify(token, "12345").expect(400);

    const verified = await verify(token, code).expect(200);
    expect(verified.body).toMatchObject({
      id: created.body.id,
      emailVerified: true,
    });

    // The flag survives a later login, whatever the token says.
    const later = await auth0.token("auth0|7", {
      profile: { email: "saraa@example.mn", email_verified: false },
    });
    const again = await call("post", "/v1/auth/login", later).expect(200);
    expect(again.body.emailVerified).toBe(true);
    const me = await call("get", "/v1/me", later).expect(200);
    expect(me.body.emailVerified).toBe(true);

    expect(mailbox.to("saraa@example.mn")).toHaveLength(1);
    await call("post", "/v1/auth/email/resend", token).expect(400);
  });

  it("a new code can be asked for once a minute and replaces the old one", async () => {
    const token = await auth0.token("auth0|8", {
      profile: { email: "tuya@example.mn" },
    });
    const created = await call("post", "/v1/auth/register", token).expect(200);
    const first = await mailbox.codeFor("tuya@example.mn");

    await call("post", "/v1/auth/email/resend", token).expect(429);

    // A minute later.
    await redis.hset(
      emailVerificationKey(created.body.id),
      "sentAt",
      Date.now() - 61_000,
    );
    const resent = await call("post", "/v1/auth/email/resend", token).expect(
      200,
    );
    expect(Date.parse(resent.body.resendAvailableAt)).toBeGreaterThan(
      Date.now(),
    );
    const second = await mailbox.codeFor("tuya@example.mn", 2);

    if (first !== second) await verify(token, first).expect(400);
    await verify(token, second).expect(200);
  });

  it("five wrong codes lock the code", async () => {
    const token = await auth0.token("auth0|9", {
      profile: { email: "bold@example.mn" },
    });
    const created = await call("post", "/v1/auth/register", token).expect(200);
    const code = await mailbox.codeFor("bold@example.mn");
    const wrong = code === "000000" ? "000001" : "000000";

    for (let i = 0; i < 5; i += 1) await verify(token, wrong).expect(400);
    await verify(token, code).expect(429);
    // The code lives in Redis with a time limit, not in Postgres.
    const ttl = await redis.pttl(emailVerificationKey(created.body.id));
    expect(ttl).toBeGreaterThan(9 * 60_000);
    expect(ttl).toBeLessThanOrEqual(10 * 60_000);

    const me = await call("get", "/v1/me", token).expect(200);
    expect(me.body.emailVerified).toBe(false);
  });

  it("someone who never registered cannot verify or ask for a code", async () => {
    const token = await auth0.token("auth0|nobody", {
      profile: { email: "nobody@example.mn" },
    });
    await verify(token, "123456").expect(404);
    await call("post", "/v1/auth/email/resend", token).expect(404);
  });
});
