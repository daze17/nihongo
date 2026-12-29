import { Inject, Injectable } from "@nestjs/common";
import type { Redis } from "ioredis";

import { redisProviderToken } from "@/common/constants/provider_tokens.constants";

export interface EmailVerificationCode {
  /** SHA-256 of the code, hex. The code itself is only ever in the email. */
  codeHash: string;
  /** Guesses made so far, right or wrong. */
  attempts: number;
  sentAt: Date;
}

/** Redis key of a user's code, before the connection's key prefix. */
export const emailVerificationKey = (userId: string) =>
  `email_verification:${userId}`;

// Counts a guess only while the code exists, so a guess that arrives just
// after expiry can't leave a key behind that never expires.
const ADD_ATTEMPT = `
if redis.call("EXISTS", KEYS[1]) == 0 then return -1 end
return redis.call("HINCRBY", KEYS[1], "attempts", 1)`;

/**
 * Verification codes, kept in Redis. One live code per user: a new one
 * replaces the old. Redis deletes the key when the code expires, so nothing
 * here checks an expiry time.
 */
@Injectable()
export class EmailVerificationStore {
  constructor(@Inject(redisProviderToken) private readonly redis: Redis) {}

  /** The user's code, or null once it has expired or been used. */
  async find(userId: string): Promise<EmailVerificationCode | null> {
    const hash = await this.redis.hgetall(emailVerificationKey(userId));
    if (!hash.codeHash || !hash.sentAt) return null;
    return {
      codeHash: hash.codeHash,
      attempts: Number(hash.attempts ?? 0),
      sentAt: new Date(Number(hash.sentAt)),
    };
  }

  /** Stores a fresh code that Redis drops after `ttlMs`, replacing any earlier one. */
  async replace(
    userId: string,
    code: { codeHash: string; sentAt: Date },
    ttlMs: number,
  ): Promise<void> {
    const key = emailVerificationKey(userId);
    await this.redis
      .multi()
      .del(key)
      .hset(key, {
        codeHash: code.codeHash,
        attempts: 0,
        sentAt: code.sentAt.getTime(),
      })
      .pexpire(key, ttlMs)
      .exec();
  }

  /** Counts one guess and returns the new total, or null when there is no code. */
  async addAttempt(userId: string): Promise<number | null> {
    const total = (await this.redis.eval(
      ADD_ATTEMPT,
      1,
      emailVerificationKey(userId),
    )) as number;
    return total < 0 ? null : total;
  }

  async delete(userId: string): Promise<void> {
    await this.redis.del(emailVerificationKey(userId));
  }
}
