export type EmailLocale = "mn" | "en";

/** `Accept-Language` to a language we have templates for. Mongolian unless English is asked for first. */
export const emailLocaleOf = (
  acceptLanguage: string | undefined,
): EmailLocale => (/^\s*en\b/i.test(acceptLanguage ?? "") ? "en" : "mn");

export interface VerificationCodeJobData {
  userId: string;
  email: string;
  code: string;
  locale: EmailLocale;
  /** ISO time the code stops working. A job that runs after it is dropped. */
  expiresAt: string;
}

export interface OutgoingMail {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}

/** The part of a nodemailer transporter we use. */
export interface MailTransport {
  sendMail(mail: OutgoingMail): Promise<unknown>;
  close?(): void;
}
