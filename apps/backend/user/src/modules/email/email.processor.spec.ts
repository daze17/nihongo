import type { ConfigService } from "@nestjs/config";
import type { Job } from "bullmq";

import { EMAIL_JOB_NAMES } from "@/common/constants/queue.constants";
import type { Configuration } from "@/config/configuration";

import { EmailProcessor } from "./email.processor";
import {
  emailLocaleOf,
  type OutgoingMail,
  type VerificationCodeJobData,
} from "./email.types";

const data = (
  overrides: Partial<VerificationCodeJobData> = {},
): VerificationCodeJobData => ({
  userId: "0b7c2a4e-1d3f-4a5b-8c9d-0e1f2a3b4c5d",
  email: "bat@example.mn",
  code: "042137",
  locale: "mn",
  expiresAt: new Date(Date.now() + 60_000).toISOString(),
  ...overrides,
});

const setup = () => {
  const sent: OutgoingMail[] = [];
  const processor = new EmailProcessor(
    {
      sendMail: async (mail) => {
        sent.push(mail);
      },
    },
    {
      get: () => "Nihongo <no-reply@nihongo.app>",
    } as unknown as ConfigService<Configuration, true>,
  );
  const run = (jobData: VerificationCodeJobData) =>
    processor.process({
      name: EMAIL_JOB_NAMES.SEND_VERIFICATION_CODE,
      data: jobData,
    } as Job);
  return { run, sent };
};

describe("EmailProcessor", () => {
  it("sends the code to the user in their language", async () => {
    const { run, sent } = setup();
    await run(data());
    await run(data({ locale: "en" }));

    expect(sent[0]).toMatchObject({
      from: "Nihongo <no-reply@nihongo.app>",
      to: "bat@example.mn",
      subject: "Nihongo: баталгаажуулах код",
    });
    expect(sent[0]?.text).toContain("042137");
    expect(sent[0]?.html).toContain("042137");
    expect(sent[1]?.subject).toBe("Nihongo: your verification code");
  });

  it("drops a code that expired while it waited in the queue", async () => {
    const { run, sent } = setup();
    await run(data({ expiresAt: new Date(Date.now() - 1).toISOString() }));
    expect(sent).toHaveLength(0);
  });
});

describe("emailLocaleOf", () => {
  it("is Mongolian unless English comes first", () => {
    expect(emailLocaleOf("en-US,en;q=0.9")).toBe("en");
    expect(emailLocaleOf("mn")).toBe("mn");
    expect(emailLocaleOf("mn,en;q=0.8")).toBe("mn");
    expect(emailLocaleOf(undefined)).toBe("mn");
  });
});
