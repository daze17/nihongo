import { ORPCError } from "@orpc/nest";
import type { User as UserRow } from "@repo/db";

import type { EmailVerificationService } from "./email_verification.service";
import type { UserRepository, UserStats } from "./user.repository";
import { UserService } from "./user.service";

const row = (overrides: Partial<UserRow> = {}): UserRow => ({
  id: "0b7c2a4e-1d3f-4a5b-8c9d-0e1f2a3b4c5d",
  auth0Sub: "google-oauth2|1",
  email: "bat@example.mn",
  emailVerified: true,
  name: "Бат",
  pictureUrl: null,
  createdAt: new Date("2026-10-25T00:00:00Z"),
  updatedAt: new Date("2026-10-25T00:00:00Z"),
  deletedAt: null,
  ...overrides,
});

const stats: UserStats = {
  userId: "0b7c2a4e-1d3f-4a5b-8c9d-0e1f2a3b4c5d",
  totalXp: 120,
  currentStreak: 3,
  longestStreak: 7,
  lastActiveDate: null,
  timezone: "UTC",
  streakFreezes: 0,
  hearts: 5,
  heartsRefillAt: null,
  gems: 40,
  updatedAt: new Date("2026-10-25T00:00:00Z"),
};

const claims = {
  sub: "google-oauth2|1",
  email: "bat@example.mn",
  emailVerified: true,
  name: "Бат",
  picture: null,
};

const profile = {
  auth0Sub: "google-oauth2|1",
  email: "bat@example.mn",
  emailVerified: true,
  name: "Бат",
  pictureUrl: null,
};

const presented = {
  id: "0b7c2a4e-1d3f-4a5b-8c9d-0e1f2a3b4c5d",
  email: "bat@example.mn",
  emailVerified: true,
  name: "Бат",
  pictureUrl: null,
  createdAt: "2026-10-25T00:00:00.000Z",
  stats: {
    totalXp: 120,
    currentStreak: 3,
    longestStreak: 7,
    hearts: 5,
    gems: 40,
  },
};

const serviceWith = (
  repository: Partial<UserRepository>,
  verification: Partial<EmailVerificationService> = {
    sendIfNeeded: async () => {},
  },
) =>
  new UserService(
    { statsFor: async () => stats, ...repository } as UserRepository,
    verification as EmailVerificationService,
  );

const codeOf = async (call: Promise<unknown>) => {
  const error = await call.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ORPCError);
  return (error as ORPCError<string, unknown>).code;
};

describe("UserService", () => {
  it("register creates the account from the token and sends a code", async () => {
    const create = jest.fn(async () => row());
    const sendIfNeeded = jest.fn(async () => {});
    const user = await serviceWith({ create }, { sendIfNeeded }).register(
      claims,
      "mn",
    );

    expect(create).toHaveBeenCalledWith(profile);
    expect(sendIfNeeded).toHaveBeenCalledWith(row(), "mn");
    expect(user).toEqual(presented);
  });

  it("register does not trust the token's flag for an email and password user", async () => {
    const create = jest.fn(async () => row());
    await serviceWith({ create }).register(
      { ...claims, sub: "auth0|1", emailVerified: true },
      "mn",
    );

    expect(create).toHaveBeenCalledWith({
      ...profile,
      auth0Sub: "auth0|1",
      emailVerified: false,
    });
  });

  it("login refreshes the profile of a registered user", async () => {
    const updateProfile = jest.fn(async () => row());
    const user = await serviceWith({ updateProfile }).login(claims, "mn");

    expect(updateProfile).toHaveBeenCalledWith(profile);
    expect(user).toEqual(presented);
  });

  it("login sends a code to someone still unverified", async () => {
    const unverified = row({ emailVerified: false });
    const sendIfNeeded = jest.fn(async () => {});
    const user = await serviceWith(
      { updateProfile: async () => unverified },
      { sendIfNeeded },
    ).login(claims, "en");

    expect(sendIfNeeded).toHaveBeenCalledWith(unverified, "en");
    expect(user.emailVerified).toBe(false);
  });

  it("login refuses someone who never registered", async () => {
    const service = serviceWith({ updateProfile: async () => null });
    expect(await codeOf(service.login(claims, "mn"))).toBe("NOT_FOUND");
  });

  it("me returns the account without creating one", async () => {
    const findByAuth0Sub = jest.fn(async () => row());
    const user = await serviceWith({ findByAuth0Sub }).me(claims);

    expect(findByAuth0Sub).toHaveBeenCalledWith("google-oauth2|1");
    expect(user).toEqual(presented);
  });

  it("me reads the stats of that account", async () => {
    const statsFor = jest.fn(async () => stats);
    await serviceWith({ findByAuth0Sub: async () => row(), statsFor }).me(
      claims,
    );

    expect(statsFor).toHaveBeenCalledWith(row().id);
  });

  it("me is NOT_FOUND for someone who never registered", async () => {
    const service = serviceWith({ findByAuth0Sub: async () => null });
    expect(await codeOf(service.me(claims))).toBe("NOT_FOUND");
  });

  it("verifyEmail returns the verified account", async () => {
    const unverified = row({ emailVerified: false });
    const verify = jest.fn(async () => row());
    const user = await serviceWith(
      { findByAuth0Sub: async () => unverified },
      { verify },
    ).verifyEmail(claims, "123456");

    expect(verify).toHaveBeenCalledWith(unverified, "123456");
    expect(user).toEqual(presented);
  });

  it("resendEmailCode says when the next code may be asked for", async () => {
    const resend = jest.fn(async () => new Date("2026-10-25T00:01:00Z"));
    const answer = await serviceWith(
      { findByAuth0Sub: async () => row({ emailVerified: false }) },
      { resend },
    ).resendEmailCode(claims, "mn");

    expect(answer).toEqual({ resendAvailableAt: "2026-10-25T00:01:00.000Z" });
  });

  it("refuses deleted accounts everywhere, and sends them nothing", async () => {
    const deleted = async () => row({ deletedAt: new Date() });
    const sendIfNeeded = jest.fn(async () => {});
    const service = serviceWith(
      { create: deleted, updateProfile: deleted, findByAuth0Sub: deleted },
      { sendIfNeeded },
    );

    expect(await codeOf(service.register(claims, "mn"))).toBe("FORBIDDEN");
    expect(await codeOf(service.login(claims, "mn"))).toBe("FORBIDDEN");
    expect(await codeOf(service.me(claims))).toBe("FORBIDDEN");
    expect(await codeOf(service.verifyEmail(claims, "123456"))).toBe(
      "FORBIDDEN",
    );
    expect(await codeOf(service.resendEmailCode(claims, "mn"))).toBe(
      "FORBIDDEN",
    );
    expect(sendIfNeeded).not.toHaveBeenCalled();
  });
});
