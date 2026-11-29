# Follows and personal alert webhooks reference Accounts with foreign keys

`Follow` rows and personal alert webhook rows use `account_id` as a foreign key to `accounts.account_id`. We choose strict relational integrity because every signed-in person is an `Account`, so allowing rows without a matching `Account` adds inconsistency with no product benefit. This reverses the earlier no-foreign-key direction that optimized for follow timing before account persistence.

Keeping `account_id` as plain text with no foreign key was considered and rejected: it keeps timing flexibility, but it weakens integrity and makes cleanup and joins harder.
