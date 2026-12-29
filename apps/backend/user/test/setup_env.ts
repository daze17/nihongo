import {
  TEST_AUDIENCE,
  TEST_DATABASE_URL,
  TEST_DOMAIN,
  TEST_REDIS_URL,
} from "./constants";

// ConfigModule validates the environment when AppModule is imported, so set it first.
Object.assign(process.env, {
  APP_ENV: "test",
  LOG_LEVEL: "warn",
  DATABASE_URL: TEST_DATABASE_URL,
  REDIS_URL: TEST_REDIS_URL,
  AUTH0_DOMAIN: TEST_DOMAIN,
  AUTH0_AUDIENCE: TEST_AUDIENCE,
});
