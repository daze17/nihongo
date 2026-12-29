import type { EmailLocale } from "../email.types";

interface Copy {
  subject: string;
  intro: string;
  expiry: (minutes: number) => string;
  ignore: string;
}

const COPY: Record<EmailLocale, Copy> = {
  mn: {
    subject: "Nihongo: баталгаажуулах код",
    intro: "Имэйл хаягаа баталгаажуулахын тулд энэ кодыг апп дээр оруулна уу:",
    expiry: (minutes) => `Код ${minutes} минутын дараа хүчингүй болно.`,
    ignore: "Хэрэв та бүртгүүлээгүй бол энэ имэйлийг үл тоомсорлоно уу.",
  },
  en: {
    subject: "Nihongo: your verification code",
    intro: "Enter this code in the app to verify your email address:",
    expiry: (minutes) => `The code stops working after ${minutes} minutes.`,
    ignore: "If you did not sign up, you can ignore this email.",
  },
};

/** Subject and both bodies of the verification email. The code is digits only, so nothing needs escaping. */
export const verificationCodeEmail = (
  locale: EmailLocale,
  code: string,
  validMinutes: number,
) => {
  const copy = COPY[locale];
  const expiry = copy.expiry(validMinutes);
  return {
    subject: copy.subject,
    text: `${copy.intro}\n\n${code}\n\n${expiry}\n${copy.ignore}\n`,
    html: `<div style="font-family:sans-serif;font-size:16px;color:#1f2937">
  <p>${copy.intro}</p>
  <p style="font-size:32px;font-weight:700;letter-spacing:6px;margin:24px 0">${code}</p>
  <p>${expiry}</p>
  <p style="color:#6b7280">${copy.ignore}</p>
</div>`,
  };
};
