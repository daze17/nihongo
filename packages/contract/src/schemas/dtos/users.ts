import { UserModel } from "@/models";
import { z } from "zod";

export const ProfileResponseBody = UserModel.pick({
  id: true,
  email: true,
  emailVerified: true,
  name: true,
  pictureUrl: true,
}).extend({ createdAt: z.iso.datetime() });
export type ProfileResponseBody = z.infer<typeof ProfileResponseBody>;

export const VerifyEmailRequestBody = z.object({
  /** The 6-digit code from the verification email. */
  code: z.string().regex(/^\d{6}$/, "6 digits"),
});
export type VerifyEmailRequestBody = z.infer<typeof VerifyEmailRequestBody>;

export const ResendEmailCodeResponseBody = z.object({
  /** When the app may ask for another code. */
  resendAvailableAt: z.iso.datetime(),
});
export type ResendEmailCodeResponseBody = z.infer<
  typeof ResendEmailCodeResponseBody
>;
