/** postgres.js client and its `close()`; closed on shutdown. */
export const databaseClientProviderToken = Symbol("DATABASE_CLIENT");

/** Drizzle client. Only `*.repository.ts` files inject it. */
export const databaseProviderToken = Symbol("DATABASE");

/** Key set that checks Auth0 token signatures. Replaced with a local key set in tests. */
export const auth0KeysProviderToken = Symbol("AUTH0_KEYS");

/** Sends email: Amazon SES in production, SMTP (Mailpit) elsewhere. Replaced with a recorder in tests. */
export const mailTransportProviderToken = Symbol("MAIL_TRANSPORT");

/** ioredis client for our own keys. BullMQ opens its own connections. */
export const redisProviderToken = Symbol("REDIS");
