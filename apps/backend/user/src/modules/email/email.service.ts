import { InjectQueue } from "@nestjs/bullmq";
import { Injectable } from "@nestjs/common";
import type { Queue } from "bullmq";

import {
  EMAIL_JOB_NAMES,
  EMAIL_JOB_OPTIONS,
  EMAIL_QUEUE_NAME,
} from "@/common/constants/queue.constants";

import type { VerificationCodeJobData } from "./email.types";

/** Puts emails on the queue. The request never waits for the mail server. */
@Injectable()
export class EmailService {
  constructor(
    @InjectQueue(EMAIL_QUEUE_NAME) private readonly emailQueue: Queue,
  ) {}

  async enqueueVerificationCode(data: VerificationCodeJobData): Promise<void> {
    await this.emailQueue.add(
      EMAIL_JOB_NAMES.SEND_VERIFICATION_CODE,
      data,
      EMAIL_JOB_OPTIONS,
    );
  }
}
