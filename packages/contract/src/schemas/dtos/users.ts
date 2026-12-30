import { UserModel, UserStatsModel } from "@/models";
import { z } from "zod";

/** The numbers the app shows next to the profile. Created with the account. */
export const UserStatsResponseBody = UserStatsModel.pick({
  totalXp: true,
  currentStreak: true,
  longestStreak: true,
  hearts: true,
  gems: true,
});
export type UserStatsResponseBody = z.infer<typeof UserStatsResponseBody>;

export const ProfileResponseBody = UserModel.pick({
  id: true,
  email: true,
  emailVerified: true,
  name: true,
  pictureUrl: true,
}).extend({ createdAt: z.iso.datetime(), stats: UserStatsResponseBody });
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
