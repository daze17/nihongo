import type { JobsOptions } from "bullmq";

export const EMAIL_QUEUE_NAME = "email";

export const EMAIL_JOB_NAMES = {
  SEND_VERIFICATION_CODE: "sendVerificationCode",
} as const;

/**
 * A send that fails is tried 3 times, 10 s then 20 s apart. Finished jobs are
 * removed at once because the job data holds the code.
 */
export const EMAIL_JOB_OPTIONS: JobsOptions = {
  attempts: 3,
  backoff: { type: "exponential", delay: 10_000 },
  removeOnComplete: true,
  removeOnFail: { age: 24 * 60 * 60 },
};
