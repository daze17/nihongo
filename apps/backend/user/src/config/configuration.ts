import { ENV } from "./schema";

/** Parses and validates environment variables. Throws one readable error. */
export const parseEnv = (
  source: Record<string, unknown> = process.env,
): ENV => {
  const result = ENV.safeParse(source);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return result.data;
};

/** ConfigModule `validate` hook: fails startup on a bad environment. */
export const validate = (config: Record<string, unknown>) => parseEnv(config);

/** Nested config read with `ConfigService.get("app.port", { infer: true })`. */
export const configuration = () => {
  const env = parseEnv();

  return {
    app: {
      env: env.APP_ENV,
      port: env.APP_PORT,
      isProduction: env.APP_ENV === "production",
      logLevel: env.LOG_LEVEL,
      corsOrigins: env.CORS_ORIGINS,
    },
    database: {
      url: env.DATABASE_URL,
      poolMax: env.DATABASE_POOL_MAX,
    },
    auth0: {
      domain: env.AUTH0_DOMAIN,
      audience: env.AUTH0_AUDIENCE,
    },
    redis: {
      // The docker-compose Redis. Production must set REDIS_URL.
      url: env.REDIS_URL ?? "redis://localhost:6380",
      // Keeps e2e jobs away from a dev server's worker on the same Redis.
      prefix: env.APP_ENV === "test" ? "nihongo_test" : "nihongo",
    },
    email: {
      from: env.EMAIL_FROM,
      smtp: { host: env.SMTP_HOST, port: env.SMTP_PORT },
      ses: {
        region: env.SES_REGION,
        accessKeyId: env.SES_ACCESS_KEY_ID,
        secretAccessKey: env.SES_SECRET_ACCESS_KEY,
      },
    },
  };
};

export type Configuration = ReturnType<typeof configuration>;
