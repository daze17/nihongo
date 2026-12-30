import { Injectable } from "@nestjs/common";
import { ORPCError } from "@orpc/nest";
import type {
  ProfileResponseBody,
  ResendEmailCodeResponseBody,
} from "@repo/contract";
import type { User } from "@repo/db";

import type { AuthClaims } from "@/common/types/authed_request";
import type { EmailLocale } from "@/modules/email/email.types";

import { EmailVerificationService } from "./email_verification.service";
import { type AuthProfile, UserRepository } from "./user.repository";

/** Auth0's own email and password users, whose email nobody has checked yet. */
const isDatabaseUser = (sub: string) => sub.startsWith("auth0|");

const profileOf = (claims: AuthClaims): AuthProfile => ({
  auth0Sub: claims.sub,
  email: claims.email,
  // Google, Apple and Facebook have checked the address themselves. An email
  // and password user is verified only by our own code.
  emailVerified: claims.emailVerified && !isDatabaseUser(claims.sub),
  name: claims.name,
  pictureUrl: claims.picture,
});

/**
 * Accounts for Auth0 users. A valid token proves who someone is; they only
 * have an account here after registering, and only use it after verifying
 * their email.
 */
@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly emailVerificationService: EmailVerificationService,
  ) {}

  /**
   * Creates the account and emails a verification code. Registering twice
   * returns the existing account.
   */
  async register(
    claims: AuthClaims,
    locale: EmailLocale,
  ): Promise<ProfileResponseBody> {
    const user = this.active(
      await this.userRepository.create(profileOf(claims)),
    );
    await this.emailVerificationService.sendIfNeeded(user, locale);
    return this.present(user);
  }

  /**
   * Signs in a registered user and refreshes their profile from the token.
   * Someone still unverified gets a new code if their last one is dead.
   */
  async login(
    claims: AuthClaims,
    locale: EmailLocale,
  ): Promise<ProfileResponseBody> {
    const user = this.active(
      await this.userRepository.updateProfile(profileOf(claims)),
    );
    await this.emailVerificationService.sendIfNeeded(user, locale);
    return this.present(user);
  }

  /** The signed-in user. Never creates one. */
  async me(claims: AuthClaims): Promise<ProfileResponseBody> {
    return this.present(await this.find(claims));
  }

  async verifyEmail(
    claims: AuthClaims,
    code: string,
  ): Promise<ProfileResponseBody> {
    const user = await this.find(claims);
    return this.present(await this.emailVerificationService.verify(user, code));
  }

  async resendEmailCode(
    claims: AuthClaims,
    locale: EmailLocale,
  ): Promise<ResendEmailCodeResponseBody> {
    const user = await this.find(claims);
    const availableAt = await this.emailVerificationService.resend(
      user,
      locale,
    );
    return { resendAvailableAt: availableAt.toISOString() };
  }

  private async find(claims: AuthClaims): Promise<User> {
    return this.active(await this.userRepository.findByAuth0Sub(claims.sub));
  }

  /** Refuses people who never registered or whose account was deleted. */
  private active(row: User | null): User {
    if (!row) {
      throw new ORPCError("NOT_FOUND", { message: "Not registered" });
    }
    if (row.deletedAt) {
      throw new ORPCError("FORBIDDEN", { message: "This account was deleted" });
    }
    return row;
  }

  private async present(row: User): Promise<ProfileResponseBody> {
    const stats = await this.userRepository.statsFor(row.id);
    return {
      id: row.id,
      email: row.email,
      emailVerified: row.emailVerified,
      name: row.name,
      pictureUrl: row.pictureUrl,
      createdAt: row.createdAt.toISOString(),
      stats: {
        totalXp: stats.totalXp,
        currentStreak: stats.currentStreak,
        longestStreak: stats.longestStreak,
        hearts: stats.hearts,
        gems: stats.gems,
      },
    };
  }
}
