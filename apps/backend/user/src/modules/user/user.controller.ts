import { Controller, Req } from "@nestjs/common";
import { Implement, implement } from "@orpc/nest";
import { contract } from "@repo/contract";

import { type AuthedRequest, authOf } from "@/common/types/authed_request";
import { emailLocaleOf } from "@/modules/email/email.types";

import { UserService } from "./user.service";

/** Implements `contract.auth` and `contract.users`. Protected by the global Auth0 guard. */
@Controller()
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Implement(contract.auth)
  auth(@Req() request: AuthedRequest) {
    const claims = authOf(request);
    // Emails go out in the app's language.
    const locale = emailLocaleOf(request.headers["accept-language"]);
    return {
      register: implement(contract.auth.register).handler(() =>
        this.userService.register(claims, locale),
      ),
      login: implement(contract.auth.login).handler(() =>
        this.userService.login(claims, locale),
      ),
      verifyEmail: implement(contract.auth.verifyEmail).handler(({ input }) =>
        this.userService.verifyEmail(claims, input.code),
      ),
      resendEmailCode: implement(contract.auth.resendEmailCode).handler(() =>
        this.userService.resendEmailCode(claims, locale),
      ),
    };
  }

  @Implement(contract.users)
  users(@Req() request: AuthedRequest) {
    const claims = authOf(request);
    return {
      me: implement(contract.users.me).handler(() =>
        this.userService.me(claims),
      ),
    };
  }
}
