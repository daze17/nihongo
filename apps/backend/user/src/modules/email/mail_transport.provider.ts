import { SendEmailCommand, SESv2Client } from "@aws-sdk/client-sesv2";
import { ConfigService } from "@nestjs/config";
import { createTransport } from "nodemailer";

import { mailTransportProviderToken } from "@/common/constants/provider_tokens.constants";
import type { Configuration } from "@/config/configuration";

import type { MailTransport } from "./email.types";

/** Amazon SES in production; plain SMTP to Mailpit everywhere else. */
export const mailTransportProvider = {
  provide: mailTransportProviderToken,
  inject: [ConfigService],
  useFactory: (
    configService: ConfigService<Configuration, true>,
  ): MailTransport => {
    const { smtp, ses } = configService.get("email", { infer: true });
    const { isProduction } = configService.get("app", { infer: true });

    if (!isProduction) {
      return createTransport({
        host: smtp.host,
        port: smtp.port,
        secure: false,
      });
    }
    // The config schema refuses to start production without these.
    if (!ses.region || !ses.accessKeyId || !ses.secretAccessKey) {
      throw new Error("SES is not configured");
    }
    const sesClient = new SESv2Client({
      region: ses.region,
      credentials: {
        accessKeyId: ses.accessKeyId,
        secretAccessKey: ses.secretAccessKey,
      },
    });
    return createTransport({ SES: { sesClient, SendEmailCommand } });
  },
};
