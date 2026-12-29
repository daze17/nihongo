import { createHash } from "node:crypto";

import { ORPCError } from "@orpc/nest";
import type { User } from "@repo/db";

import type { EmailService } from "@/modules/email/email.service";
import type { VerificationCodeJobData } from "@/modules/email/email.types";

import { EmailVerificationService } from "./email_verification.service";
import type {
  EmailVerificationCode,
  EmailVerificationStore,
} from "./email_verification.store";
import type { UserRepository } from "./user.repository";

const NOW = new Date("2026-12-30T03:00:00Z");
const USER_ID = "0b7c2a4e-1d3f-4a5b-8c9d-0e1f2a3b4c5d";

const user = (overrides: Partial<User> = {}): User => ({
  id: USER_ID,
  auth0Sub: "auth0|1",
  email: "bat@example.mn",
  emailVerified: false,
  name: "Бат",
  pictureUrl: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  ...overrides,
});

const stored = (
  code: string,
  overrides: Partial<EmailVerificationCode> = {},
): EmailVerificationCode => ({
  codeHash: createHash("sha256").update(code).digest("hex"),
  attempts: 0,
  sentAt: NOW,
  ...overrides,
});

/** The service with an in-memory store and a queue that records jobs. */
const setup = (current: EmailVerificationCode | null = null) => {
  const state = { current, ttlMs: 0 };
  const jobs: VerificationCodeJobData[] = [];
  const markEmailVerified = jest.fn(async () => user({ emailVerified: true }));

  const store = {
    find: async () => state.current && { ...state.current },
    replace: async (
      _userId: string,
      code: Omit<EmailVerificationCode, "attempts">,
      ttlMs: number,
    ) => {
      state.current = { ...code, attempts: 0 };
      state.ttlMs = ttlMs;
    },
    addAttempt: async () => {
      if (!state.current) return null;
      state.current.attempts += 1;
      return state.current.attempts;
    },
    delete: async () => {
      state.current = null;
    },
  } as unknown as EmailVerificationStore;

  const service = new EmailVerificationService(
    store,
    { markEmailVerified } as unknown as UserRepository,
    {
      enqueueVerificationCode: async (data: VerificationCodeJobData) => {
        jobs.push(data);
      },
    } as unknown as EmailService,
  );
  return { service, state, jobs, markEmailVerified };
};

const codeOf = async (call: Promise<unknown>) => {
  const error = await call.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ORPCError);
  return (error as ORPCError<string, unknown>).code;
};

describe("EmailVerificationService", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("sends a 6-digit code and stores only its hash", async () => {
    const { service, state, jobs } = setup();
    await service.sendIfNeeded(user(), "mn");

    expect(jobs).toHaveLength(1);
    const job = jobs[0]!;
    expect(job).toMatchObject({
      userId: USER_ID,
      email: "bat@example.mn",
      locale: "mn",
      expiresAt: "2026-12-30T03:10:00.000Z",
    });
    expect(job.code).toMatch(/^\d{6}$/);
    expect(state.current).toEqual(stored(job.code));
    expect(state.ttlMs).toBe(10 * 60_000);
  });

  it("sends nothing to a verified user, or to one holding a live code", async () => {
    const verified = setup();
    await verified.service.sendIfNeeded(user({ emailVerified: true }), "mn");
    expect(verified.jobs).toHaveLength(0);

    const holding = setup(stored("123456"));
    await holding.service.sendIfNeeded(user(), "mn");
    expect(holding.jobs).toHaveLength(0);
  });

  it("replaces a code that ran out of guesses", async () => {
    const { service, state, jobs } = setup(stored("123456", { attempts: 5 }));
    await service.sendIfNeeded(user(), "mn");

    expect(jobs).toHaveLength(1);
    expect(state.current?.attempts).toBe(0);
  });

  it("the right code verifies the user and removes the code", async () => {
    const { service, state, markEmailVerified } = setup(stored("123456"));
    const verified = await service.verify(user(), "123456");

    expect(verified.emailVerified).toBe(true);
    expect(markEmailVerified).toHaveBeenCalledWith(USER_ID);
    expect(state.current).toBeNull();
  });

  it("a wrong code is counted and refused", async () => {
    const { service, state, markEmailVerified } = setup(stored("123456"));

    expect(await codeOf(service.verify(user(), "000000"))).toBe("BAD_REQUEST");
    expect(state.current?.attempts).toBe(1);
    expect(markEmailVerified).not.toHaveBeenCalled();
  });

  it("the fifth guess can still be right; a sixth is refused", async () => {
    const fifth = setup(stored("123456", { attempts: 4 }));
    expect((await fifth.service.verify(user(), "123456")).emailVerified).toBe(
      true,
    );

    const sixth = setup(stored("123456", { attempts: 5 }));
    expect(await codeOf(sixth.service.verify(user(), "123456"))).toBe(
      "TOO_MANY_REQUESTS",
    );
    expect(sixth.markEmailVerified).not.toHaveBeenCalled();
  });

  it("a code Redis has already dropped is refused", async () => {
    expect(await codeOf(setup().service.verify(user(), "123456"))).toBe(
      "BAD_REQUEST",
    );
  });

  it("verifying an already verified user changes nothing", async () => {
    const { service, markEmailVerified } = setup();
    const already = user({ emailVerified: true });

    expect(await service.verify(already, "000000")).toBe(already);
    expect(markEmailVerified).not.toHaveBeenCalled();
  });

  it("resend waits a minute after the last code", async () => {
    const { service, jobs } = setup(stored("123456"));

    jest.setSystemTime(NOW.getTime() + 59_000);
    expect(await codeOf(service.resend(user(), "mn"))).toBe(
      "TOO_MANY_REQUESTS",
    );
    expect(jobs).toHaveLength(0);

    jest.setSystemTime(NOW.getTime() + 60_000);
    const availableAt = await service.resend(user(), "en");
    expect(availableAt.toISOString()).toBe("2026-12-30T03:02:00.000Z");
    expect(jobs).toHaveLength(1);
    expect(jobs[0]?.locale).toBe("en");
  });

  it("resend refuses a verified user", async () => {
    const { service } = setup();
    expect(
      await codeOf(service.resend(user({ emailVerified: true }), "mn")),
    ).toBe("BAD_REQUEST");
  });
});
