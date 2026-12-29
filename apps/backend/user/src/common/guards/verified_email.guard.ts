import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  UseGuards,
} from "@nestjs/common";

import { type AuthedRequest, authOf } from "@/common/types/authed_request";
import { UserRepository } from "@/modules/user/user.repository";

/**
 * Refuses signed-in users who haven't verified their email. Runs after the
 * global Auth0 guard. The module using it must import UserModule.
 */
@Injectable()
export class VerifiedEmailGuard implements CanActivate {
  constructor(private readonly userRepository: UserRepository) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthedRequest>();
    const user = await this.userRepository.findByAuth0Sub(authOf(request).sub);
    if (!user?.emailVerified) {
      throw new ForbiddenException("Verify your email first");
    }
    return true;
  }
}

/** Put on a controller or route that only verified users may call. */
export const RequireVerifiedEmail = () => UseGuards(VerifiedEmailGuard);
