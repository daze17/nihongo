import { OnWorkerEvent, Processor, WorkerHost } from "@nestjs/bullmq";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Job } from "bullmq";

import { VERIFICATION_CODE_TTL_MS } from "@/common/constants/email_verification.constants";
import { mailTransportProviderToken } from "@/common/constants/provider_tokens.constants";
import {
  EMAIL_JOB_NAMES,
  EMAIL_QUEUE_NAME,
} from "@/common/constants/queue.constants";
import type { Configuration } from "@/config/configuration";

import type { MailTransport, VerificationCodeJobData } from "./email.types";
import { verificationCodeEmail } from "./templates/verification_code";

/** Takes jobs off the email queue and sends them. Throwing makes BullMQ retry. */
@Injectable()
@Processor(EMAIL_QUEUE_NAME)
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  constructor(
    @Inject(mailTransportProviderToken)
    private readonly transport: MailTransport,
    private readonly configService: ConfigService<Configuration, true>,
  ) {
    super();
  }

  async process(job: Job): Promise<void> {
    switch (job.name) {
      case EMAIL_JOB_NAMES.SEND_VERIFICATION_CODE:
        return this.sendVerificationCode(job.data as VerificationCodeJobData);
      default:
        this.logger.warn(`Unknown email job "${job.name}"`);
    }
  }

  // The user already got a 200, so a mail that is never sent goes unnoticed
  // unless it is reported here. Earlier attempts are retried.
  @OnWorkerEvent("failed")
  onFailed(job: Job | undefined, error: Error): void {
    if (!job || job.attemptsMade < (job.opts.attempts ?? 1)) return;
    const { userId } = job.data as { userId?: string };
    this.logger.error(
      `Email job ${job.name} for user ${userId} failed after ${job.attemptsMade} attempts`,
      error.stack,
    );
  }

  private async sendVerificationCode(
    data: VerificationCodeJobData,
  ): Promise<void> {
    // The queue was backed up for longer than the code lives: don't send a dead code.
    if (new Date(data.expiresAt).getTime() <= Date.now()) {
      this.logger.warn(
        `Verification code for user ${data.userId} expired in the queue`,
      );
      return;
    }
    const from = this.configService.get("email.from", { infer: true });
    await this.transport.sendMail({
      from,
      to: data.email,
      ...verificationCodeEmail(
        data.locale,
        data.code,
        VERIFICATION_CODE_TTL_MS / 60_000,
      ),
    });
  }
}
