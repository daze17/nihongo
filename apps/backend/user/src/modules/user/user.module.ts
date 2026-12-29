import { Module } from "@nestjs/common";

import { EmailModule } from "@/modules/email/email.module";

import { EmailVerificationService } from "./email_verification.service";
import { EmailVerificationStore } from "./email_verification.store";
import { UserController } from "./user.controller";
import { UserRepository } from "./user.repository";
import { UserService } from "./user.service";

@Module({
  imports: [EmailModule],
  controllers: [UserController],
  providers: [
    UserService,
    UserRepository,
    EmailVerificationService,
    EmailVerificationStore,
  ],
  // VerifiedEmailGuard looks the user up.
  exports: [UserRepository],
})
export class UserModule {}
