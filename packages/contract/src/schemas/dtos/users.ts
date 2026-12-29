import { UserModel } from "@/models";
import { z } from "zod";
import { id } from "zod/locales";

export const MeResponseBody = z.object({
  id: z.uuid(),
  email: z.email().nullable(),
  emailVerified: z.boolean(),
  name: z.string().nullable(),
  pictureUrl: z.url().nullable(),
  createdAt: z.iso.datetime(),
});
export type MeResponseBody = z.infer<typeof MeResponseBody>;

export const ProfileResponseBody = UserModel.pick({
  id: true,
  email: true,
  emailVerified: true,
  name: true,
  pictureUrl: true,
}).extend({ createdAt: z.iso.datetime() });
export type ProfileResponseBody = z.infer<typeof ProfileResponseBody>;
