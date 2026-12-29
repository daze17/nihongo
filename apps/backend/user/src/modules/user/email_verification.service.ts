import { createHash, randomInt, timingSafeEqual } from "node:crypto";

import { Injectable } from "@nestjs/common";
import { ORPCError } from "@orpc/nest";
import type { User } from "@repo/db";

import {
  VERIFICATION_CODE_MAX_ATTEMPTS,
  VERIFICATION_CODE_RESEND_COOLDOWN_MS,
  VERIFICATION_CODE_TTL_MS,
} from "@/common/constants/email_verification.constants";
import { EmailService } from "@/modules/email/email.service";
import type { EmailLocale } from "@/modules/email/email.types";

import { EmailVerificationStore } from "./email_verification.store";
import { UserRepository } from "./user.repository";

const hashOf = (code: string) => createHash("sha256").update(code).digest();

/**
 * Proves a user owns their email with a 6-digit code sent to it. The code
 * lives 10 minutes in Redis and allows 5 guesses; a new one can be asked for
 * once a minute.
 */
@Injectable()
export class EmailVerificationService {
  constructor(
    private readonly emailVerificationStore: EmailVerificationStore,
    private readonly userRepository: UserRepository,
    private readonly emailService: EmailService,
  ) {}

  /** Sends a code unless the user is verified or already holds one that still works. */
  async sendIfNeeded(user: User, locale: EmailLocale): Promise<void> {
    if (user.emailVerified || !user.email) return;
    const current = await this.emailVerificationStore.find(user.id);
    if (current && current.attempts < VERIFICATION_CODE_MAX_ATTEMPTS) return;
    await this.send(user.id, user.email, locale);
  }

  /** Sends a new code on request. Returns when the next one may be asked for. */
  async resend(user: User, locale: EmailLocale): Promise<Date> {
    if (user.emailVerified) {
      throw new ORPCError("BAD_REQUEST", {
        message: "Email is already verified",
      });
    }
    if (!user.email) {
      throw new ORPCError("BAD_REQUEST", {
        message: "This account has no email",
      });
    }
    const current = await this.emailVerificationStore.find(user.id);
    const availableAt = current
      ? current.sentAt.getTime() + VERIFICATION_CODE_RESEND_COOLDOWN_MS
      : 0;
    if (availableAt > Date.now()) {
      throw new ORPCError("TOO_MANY_REQUESTS", {
        message: "A code was sent less than a minute ago",
      });
    }
    const sentAt = await this.send(user.id, user.email, locale);
    return new Date(sentAt.getTime() + VERIFICATION_CODE_RESEND_COOLDOWN_MS);
  }

  /** Checks the code. Returns the user, now verified; throws when the code doesn't pass. */
  async verify(user: User, code: string): Promise<User> {
    if (user.emailVerified) return user;

    const current = await this.emailVerificationStore.find(user.id);
    // The guess is counted before it is checked, in one Redis step, so
    // parallel requests can't get more than 5 guesses between them.
    const attempts = current
      ? await this.emailVerificationStore.addAttempt(user.id)
      : null;
    if (!current || attempts === null) {
      throw new ORPCError("BAD_REQUEST", {
        message: "The code has expired. Ask for a new one",
      });
    }
    if (attempts > VERIFICATION_CODE_MAX_ATTEMPTS) {
      throw new ORPCError("TOO_MANY_REQUESTS", {
        message: "Too many wrong codes. Ask for a new one",
      });
    }
    if (!timingSafeEqual(hashOf(code), Buffer.from(current.codeHash, "hex"))) {
      throw new ORPCError("BAD_REQUEST", { message: "Wrong code" });
    }

    const verified = await this.userRepository.markEmailVerified(user.id);
    await this.emailVerificationStore.delete(user.id);
    return verified;
  }

  private async send(
    userId: string,
    email: string,
    locale: EmailLocale,
  ): Promise<Date> {
    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const sentAt = new Date();

    await this.emailVerificationStore.replace(
      userId,
      { codeHash: hashOf(code).toString("hex"), sentAt },
      VERIFICATION_CODE_TTL_MS,
    );
    await this.emailService.enqueueVerificationCode({
      userId,
      email,
      code,
      locale,
      expiresAt: new Date(
        sentAt.getTime() + VERIFICATION_CODE_TTL_MS,
      ).toISOString(),
    });
    return sentAt;
  }
}
