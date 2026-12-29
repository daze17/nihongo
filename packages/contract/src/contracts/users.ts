import { oc } from "@orpc/contract";

import { ProfileResponseBody } from "@/schemas/dtos/users";
import { requiresAuth } from "./auth";

export const usersContract = {
  me: oc
    .route({
      method: "GET",
      path: "/v1/me",
      summary: "Signed-in user. 404 if they never registered.",
      tags: ["users"],
      spec: requiresAuth,
    })
    .output(ProfileResponseBody),
};
