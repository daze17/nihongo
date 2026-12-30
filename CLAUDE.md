# Project rules

## Database queries (Drizzle)

- Read rows with the Drizzle query API (`db.query.<table>.findFirst` / `findMany`) whenever it
  can express the read. Do not write `db.select().from(table).where(...)` for a plain lookup.

  ```ts
  // Yes
  const row = await db.query.users.findFirst({
    where: eq(users.auth0Sub, auth0Sub),
  });

  // No
  const [row] = await db
    .select()
    .from(users)
    .where(eq(users.auth0Sub, auth0Sub));
  ```

- Use `db.select()` only where the query API cannot do it: aggregates, `group by`, joins on
  tables with no declared relation, or a custom column projection.
- Writes stay on `db.insert` / `db.update` / `db.delete`.
