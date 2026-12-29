import { type ExecutionContext, ForbiddenException } from "@nestjs/common";

import type { UserRepository } from "@/modules/user/user.repository";

import { VerifiedEmailGuard } from "./verified_email.guard";

const context = {
  switchToHttp: () => ({ getRequest: () => ({ auth: { sub: "auth0|1" } }) }),
} as unknown as ExecutionContext;

const guardFor = (user: { emailVerified: boolean } | null) =>
  new VerifiedEmailGuard({
    findByAuth0Sub: async () => user,
  } as unknown as UserRepository);

describe("VerifiedEmailGuard", () => {
  it("lets a verified user through", async () => {
    expect(await guardFor({ emailVerified: true }).canActivate(context)).toBe(
      true,
    );
  });

  it("refuses an unverified or unregistered user", async () => {
    await expect(
      guardFor({ emailVerified: false }).canActivate(context),
    ).rejects.toBeInstanceOf(ForbiddenException);
    await expect(guardFor(null).canActivate(context)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
