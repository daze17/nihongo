import { parseEnv } from "./configuration";

const base = { DATABASE_URL: "postgres://u:p@localhost:5432/db" };

const production = {
  APP_ENV: "production",
  AUTH0_DOMAIN: "nihongo.jp.auth0.com",
  AUTH0_AUDIENCE: "https://api.nihongo.app",
  REDIS_URL: "rediss://default:secret@redis.example.com:6379",
  SES_REGION: "ap-northeast-1",
  SES_ACCESS_KEY_ID: "AKIAEXAMPLE",
  SES_SECRET_ACCESS_KEY: "secret",
};

describe("parseEnv", () => {
  it("applies defaults", () => {
    const env = parseEnv(base);
    expect(env.APP_PORT).toBe(3000);
    expect(env.APP_ENV).toBe("development");
    expect(env.CORS_ORIGINS).toEqual([]);
  });

  it("requires Auth0 settings in production only", () => {
    expect(() => parseEnv({ ...base, APP_ENV: "production" })).toThrow(
      /AUTH0_DOMAIN/,
    );
    expect(() => parseEnv({ ...base, APP_ENV: "development" })).not.toThrow();
    const env = parseEnv({ ...base, ...production });
    expect(env.AUTH0_DOMAIN).toBe("nihongo.jp.auth0.com");
  });

  it("requires Redis and SES settings in production only", () => {
    expect(() =>
      parseEnv({ ...base, ...production, REDIS_URL: undefined }),
    ).toThrow(/REDIS_URL/);
    expect(() =>
      parseEnv({ ...base, ...production, SES_SECRET_ACCESS_KEY: "" }),
    ).toThrow(/SES_REGION/);

    const env = parseEnv(base);
    expect(env.REDIS_URL).toBeUndefined();
    expect(env.SMTP_PORT).toBe(1025);
  });

  it("treats an empty value as unset", () => {
    expect(
      parseEnv({ ...base, AUTH0_DOMAIN: "" }).AUTH0_DOMAIN,
    ).toBeUndefined();
  });

  it("rejects a non-postgres database url", () => {
    expect(() => parseEnv({ DATABASE_URL: "mysql://localhost/db" })).toThrow(
      /DATABASE_URL/,
    );
  });

  it("splits CORS origins", () => {
    const env = parseEnv({
      ...base,
      CORS_ORIGINS: "https://a.dev, https://b.dev",
    });
    expect(env.CORS_ORIGINS).toEqual(["https://a.dev", "https://b.dev"]);
  });
});
