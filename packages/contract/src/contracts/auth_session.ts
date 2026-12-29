import { oc } from "@orpc/contract";

import {
  ProfileResponseBody,
  ResendEmailCodeResponseBody,
  VerifyEmailRequestBody,
} from "@/schemas/dtos/users";
import { requiresAuth } from "./auth";

/**
 * Called by the app right after Auth0 returns a token. Auth0 owns the
 * credentials; these routes decide whether the person has an account here.
 */
export const authContract = {
  register: oc
    .route({
      method: "POST",
      path: "/v1/auth/register",
      summary:
        "Creates the account for the Auth0 user in the token and emails a verification code. Returns the existing account if already registered.",
      tags: ["auth"],
      spec: requiresAuth,
    })
    .output(ProfileResponseBody),
  login: oc
    .route({
      method: "POST",
      path: "/v1/auth/login",
      summary:
        "Signs in a registered user and refreshes their profile from the token. 404 if they never registered.",
      tags: ["auth"],
      spec: requiresAuth,
    })
    .output(ProfileResponseBody),
  verifyEmail: oc
    .route({
      method: "POST",
      path: "/v1/auth/email/verify",
      summary:
        "Checks the emailed code and marks the email verified. 400 for a wrong or expired code, 429 after too many wrong codes.",
      tags: ["auth"],
      spec: requiresAuth,
    })
    .input(VerifyEmailRequestBody)
    .output(ProfileResponseBody),
  resendEmailCode: oc
    .route({
      method: "POST",
      path: "/v1/auth/email/resend",
      summary:
        "Emails a new verification code and cancels the old one. 429 if the last one was sent less than a minute ago.",
      tags: ["auth"],
      spec: requiresAuth,
    })
    .output(ResendEmailCodeResponseBody),
};
