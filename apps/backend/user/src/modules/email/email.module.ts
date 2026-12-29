import { BullModule } from "@nestjs/bullmq";
import { Inject, Module, type OnApplicationShutdown } from "@nestjs/common";

import { mailTransportProviderToken } from "@/common/constants/provider_tokens.constants";
import { EMAIL_QUEUE_NAME } from "@/common/constants/queue.constants";

import { EmailProcessor } from "./email.processor";
import { EmailService } from "./email.service";
import type { MailTransport } from "./email.types";
import { mailTransportProvider } from "./mail_transport.provider";

/**
 * Outgoing email. Other modules call EmailService, which queues a job in
 * Redis; EmailProcessor, in this same process, sends it.
 */
@Module({
  imports: [BullModule.registerQueue({ name: EMAIL_QUEUE_NAME })],
  providers: [mailTransportProvider, EmailService, EmailProcessor],
  exports: [EmailService],
})
export class EmailModule implements OnApplicationShutdown {
  constructor(
    @Inject(mailTransportProviderToken)
    private readonly transport: MailTransport,
  ) {}

  onApplicationShutdown() {
    this.transport.close?.();
  }
}
