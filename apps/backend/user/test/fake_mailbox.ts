import type { MailTransport, OutgoingMail } from "@/modules/email/email.types";

/** Stands in for the mail server: keeps what the worker sends so tests can read it. */
export const fakeMailbox = () => {
  const sent: OutgoingMail[] = [];
  const transport: MailTransport = {
    sendMail: async (mail) => {
      sent.push(mail);
    },
  };

  /** Mails to an address, oldest first. */
  const to = (email: string) => sent.filter((mail) => mail.to === email);

  /** Waits for the worker to deliver mail number `count` to the address, and returns its code. */
  const codeFor = async (email: string, count = 1): Promise<string> => {
    const deadline = Date.now() + 5000;
    while (to(email).length < count) {
      if (Date.now() > deadline) {
        throw new Error(`mail ${count} for ${email} never arrived`);
      }
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
    const code = /\b\d{6}\b/.exec(to(email)[count - 1]!.text)?.[0];
    if (!code) throw new Error(`no code in the mail for ${email}`);
    return code;
  };

  return { transport, to, codeFor };
};
