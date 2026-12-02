# Follows and personal alert webhooks reference Accounts with foreign keys

**Status (2026-12):** The decision below still stands. The schema has not added these foreign keys yet: `follows.account_id` and `alert_webhooks.account_id` remain plain text with the same shape checks as `accounts.account_id`. [docs/price-tables.md](../price-tables.md) and [src/server/db/schema.ts](../../src/server/db/schema.ts) match that. Build-plan step 49 does not add the migration; a later step needs its own spec.

`Follow` rows and personal alert webhook rows use `account_id` as a foreign key to `accounts.account_id`. We choose strict relational integrity because every signed-in person is an `Account`, so allowing rows without a matching `Account` adds inconsistency with no product benefit. This reverses the earlier no-foreign-key direction that optimized for follow timing before account persistence.

Keeping `account_id` as plain text with no foreign key was considered and rejected: it keeps timing flexibility, but it weakens integrity and makes cleanup and joins harder.
