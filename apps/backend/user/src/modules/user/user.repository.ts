import { Inject, Injectable } from "@nestjs/common";
import { eq, type User, users, userStats } from "@repo/db";

import { databaseProviderToken } from "@/common/constants/provider_tokens.constants";
import type {
  Database,
  DbExecutor,
} from "@/modules/database/database.providers";

export interface AuthProfile {
  auth0Sub: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  pictureUrl: string | null;
}

export type UserStats = typeof userStats.$inferSelect;

/** The only place the users and user_stats tables are queried. */
@Injectable()
export class UserRepository {
  constructor(@Inject(databaseProviderToken) private readonly db: Database) {}

  async findByAuth0Sub(
    auth0Sub: string,
    db: DbExecutor = this.db,
  ): Promise<User | null> {
    const row = await db.query.users.findFirst({
      where: eq(users.auth0Sub, auth0Sub),
    });
    return row ?? null;
  }

  /**
   * Inserts the user and their stats row together. A second call for the same
   * Auth0 user changes nothing and returns the row that is already there.
   */
  async create(profile: AuthProfile, db: DbExecutor = this.db): Promise<User> {
    return db.transaction(async (tx) => {
      await tx
        .insert(users)
        .values(profile)
        .onConflictDoNothing({ target: users.auth0Sub });
      const row = await this.findByAuth0Sub(profile.auth0Sub, tx);
      if (!row) throw new Error("user missing right after insert");
      await tx
        .insert(userStats)
        .values({ userId: row.id })
        .onConflictDoNothing();
      return row;
    });
  }

  /** The user's stats row, created with the account. */
  async statsFor(userId: string, db: DbExecutor = this.db): Promise<UserStats> {
    const row = await db.query.userStats.findFirst({
      where: eq(userStats.userId, userId),
    });
    if (!row) throw new Error("user stats missing");
    return row;
  }

  /**
   * Refreshes the profile fields the token carries and keeps stored values
   * the token leaves out. Null when the user doesn't exist. `emailVerified`
   * is never taken from a later token: our own code check decides it.
   */
  async updateProfile(
    profile: AuthProfile,
    db: DbExecutor = this.db,
  ): Promise<User | null> {
    const known = Object.fromEntries(
      Object.entries({
        email: profile.email,
        name: profile.name,
        pictureUrl: profile.pictureUrl,
      }).filter(([, value]) => value !== null),
    );
    const [row] = await db
      .update(users)
      .set({ ...known, updatedAt: new Date() })
      .where(eq(users.auth0Sub, profile.auth0Sub))
      .returning();
    return row ?? null;
  }

  async markEmailVerified(id: string, db: DbExecutor = this.db): Promise<User> {
    const [row] = await db
      .update(users)
      .set({ emailVerified: true, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    if (!row) throw new Error("user missing while verifying email");
    return row;
  }
}
