# Database rename audit

Agreed glossary renames for the live Postgres schema.

**Status:** implemented in migration [`drizzle/0018_glossary_renames.sql`](../drizzle/0018_glossary_renames.sql) with matching updates in [`src/server/db/schema.ts`](../src/server/db/schema.ts), app code, tests, [price-tables.md](price-tables.md), and [architecture.md](architecture.md). Apply with `pnpm db:migrate` on each database that still has the old names.

Source of truth for terms: [GLOSSARY.md](../GLOSSARY.md). Picture of current names: [price-tables.md](price-tables.md).

Note: `review_items` holds only Untracked model, Retirement, and Absence rows. Price change and Unreadable amount stay on `observation_items`.

## Agreed renames

| Current (before 0018) | New |
| --- | --- |
| table `candidate_models` | `review_items` |
| enum type `candidate_status` | `review_item_status` |
| enum type `candidate_kind` | `review_item_kind` |
| unique `candidate_models_source_id_raw_slug_kind` | `review_items_source_id_raw_slug_kind` |
| FKs / sequence `candidate_models_*` | `review_items_*` |
| enum value `new_name` | `untracked_model` |
| enum value `gone` | `absence` |
| column `models.deprecated_at` | `retired_at` |
| `source_type` value `aggregator` | `witness` |
| `model_alias_kind` value `aggregator_slug` | `witness_slug` |
| column `verification_flags.aggregator_value` | `witness_value` |
| `fetch_trigger_reason` value `aggregator_disagreement` | `witness_disagreement` |
| `review_status` value `flagged` | `needs_review` (and column default) |
| table `verification_flags` | `witness_disagreements` |
| enum type `verification_flag_resolution` | `witness_disagreement_resolution` |
| FKs / sequence `verification_flags_*` | `witness_disagreements_*` |
| columns `requests.suggested_by`, `requests.suggested_at` | `requested_by`, `requested_at` |

## Leave as-is

| Name | Why |
| --- | --- |
| enum value `retirement` | Matches glossary Retirement. Avoid is “retirement hint”, not this value. |
| enum value `dated_snapshot` | Homonym. Means a dated API id alias, not an Observation. |
| checks `accounts_id_is_provider_account`, `follows_account_id_is_provider_account`, `alert_webhooks_account_id_is_provider_account` | Homonym. Means Google/GitHub login, not Lab. |

## Forward SQL (as applied in 0018)

```sql
-- 1. review_status: flagged -> needs_review
ALTER TYPE "public"."review_status" RENAME VALUE 'flagged' TO 'needs_review';
ALTER TABLE "observation_items" ALTER COLUMN "review_status" SET DEFAULT 'needs_review';

-- 2. source_type: aggregator -> witness
ALTER TYPE "public"."source_type" RENAME VALUE 'aggregator' TO 'witness';

-- 3. model_alias_kind: aggregator_slug -> witness_slug
ALTER TYPE "public"."model_alias_kind" RENAME VALUE 'aggregator_slug' TO 'witness_slug';

-- 4. fetch_trigger_reason: aggregator_disagreement -> witness_disagreement
ALTER TYPE "public"."fetch_trigger_reason" RENAME VALUE 'aggregator_disagreement' TO 'witness_disagreement';

-- 5. models.deprecated_at -> retired_at
ALTER TABLE "models" RENAME COLUMN "deprecated_at" TO "retired_at";

-- 6. requests.suggested_* -> requested_*
ALTER TABLE "requests" DROP CONSTRAINT "requests_lab_name_key_matches_name";
ALTER TABLE "requests" RENAME COLUMN "suggested_by" TO "requested_by";
ALTER TABLE "requests" RENAME COLUMN "suggested_at" TO "requested_at";
ALTER TABLE "requests" ADD CONSTRAINT "requests_lab_name_key_matches_name" CHECK (
  "requests"."kind" = 'lab'
  AND length(btrim("requests"."lab_name")) > 0
  AND "requests"."lab_name_key" = lower(btrim("requests"."lab_name"))
  AND length(btrim("requests"."requested_by")) > 0
);

-- 7. candidate_kind values (type name still candidate_kind)
ALTER TYPE "public"."candidate_kind" RENAME VALUE 'new_name' TO 'untracked_model';
ALTER TYPE "public"."candidate_kind" RENAME VALUE 'gone' TO 'absence';
ALTER TABLE "candidate_models" ALTER COLUMN "kind" SET DEFAULT 'untracked_model';

-- 8. Rename candidate enum types
ALTER TYPE "public"."candidate_status" RENAME TO "review_item_status";
ALTER TYPE "public"."candidate_kind" RENAME TO "review_item_kind";

-- 9. candidate_models -> review_items (table, sequence, constraints)
ALTER TABLE "candidate_models" RENAME TO "review_items";
ALTER SEQUENCE "candidate_models_id_seq" RENAME TO "review_items_id_seq";
ALTER TABLE "review_items" RENAME CONSTRAINT "candidate_models_lab_id_labs_id_fk" TO "review_items_lab_id_labs_id_fk";
ALTER TABLE "review_items" RENAME CONSTRAINT "candidate_models_source_id_sources_id_fk" TO "review_items_source_id_sources_id_fk";
ALTER TABLE "review_items" RENAME CONSTRAINT "candidate_models_resolved_model_id_models_id_fk" TO "review_items_resolved_model_id_models_id_fk";
ALTER TABLE "review_items" RENAME CONSTRAINT "candidate_models_source_id_raw_slug_kind" TO "review_items_source_id_raw_slug_kind";

-- 10. verification_flags.aggregator_value -> witness_value
ALTER TABLE "verification_flags" RENAME COLUMN "aggregator_value" TO "witness_value";

-- 11. Rename verification_flag_resolution enum type
ALTER TYPE "public"."verification_flag_resolution" RENAME TO "witness_disagreement_resolution";

-- 12. verification_flags -> witness_disagreements (table, sequence, FKs)
ALTER TABLE "verification_flags" RENAME TO "witness_disagreements";
ALTER SEQUENCE "verification_flags_id_seq" RENAME TO "witness_disagreements_id_seq";
ALTER TABLE "witness_disagreements" RENAME CONSTRAINT "verification_flags_offering_id_offerings_id_fk" TO "witness_disagreements_offering_id_offerings_id_fk";
ALTER TABLE "witness_disagreements" RENAME CONSTRAINT "verification_flags_source_id_sources_id_fk" TO "witness_disagreements_source_id_sources_id_fk";
```

## Undo SQL (reverse of forward)

```sql
-- Undo 12
ALTER TABLE "witness_disagreements" RENAME CONSTRAINT "witness_disagreements_source_id_sources_id_fk" TO "verification_flags_source_id_sources_id_fk";
ALTER TABLE "witness_disagreements" RENAME CONSTRAINT "witness_disagreements_offering_id_offerings_id_fk" TO "verification_flags_offering_id_offerings_id_fk";
ALTER SEQUENCE "witness_disagreements_id_seq" RENAME TO "verification_flags_id_seq";
ALTER TABLE "witness_disagreements" RENAME TO "verification_flags";

-- Undo 11
ALTER TYPE "public"."witness_disagreement_resolution" RENAME TO "verification_flag_resolution";

-- Undo 10
ALTER TABLE "verification_flags" RENAME COLUMN "witness_value" TO "aggregator_value";

-- Undo 9
ALTER TABLE "review_items" RENAME CONSTRAINT "review_items_source_id_raw_slug_kind" TO "candidate_models_source_id_raw_slug_kind";
ALTER TABLE "review_items" RENAME CONSTRAINT "review_items_resolved_model_id_models_id_fk" TO "candidate_models_resolved_model_id_models_id_fk";
ALTER TABLE "review_items" RENAME CONSTRAINT "review_items_source_id_sources_id_fk" TO "candidate_models_source_id_sources_id_fk";
ALTER TABLE "review_items" RENAME CONSTRAINT "review_items_lab_id_labs_id_fk" TO "candidate_models_lab_id_labs_id_fk";
ALTER SEQUENCE "review_items_id_seq" RENAME TO "candidate_models_id_seq";
ALTER TABLE "review_items" RENAME TO "candidate_models";

-- Undo 8
ALTER TYPE "public"."review_item_kind" RENAME TO "candidate_kind";
ALTER TYPE "public"."review_item_status" RENAME TO "candidate_status";

-- Undo 7
ALTER TABLE "candidate_models" ALTER COLUMN "kind" SET DEFAULT 'new_name';
ALTER TYPE "public"."candidate_kind" RENAME VALUE 'absence' TO 'gone';
ALTER TYPE "public"."candidate_kind" RENAME VALUE 'untracked_model' TO 'new_name';

-- Undo 6
ALTER TABLE "requests" DROP CONSTRAINT "requests_lab_name_key_matches_name";
ALTER TABLE "requests" RENAME COLUMN "requested_by" TO "suggested_by";
ALTER TABLE "requests" RENAME COLUMN "requested_at" TO "suggested_at";
ALTER TABLE "requests" ADD CONSTRAINT "requests_lab_name_key_matches_name" CHECK (
  "requests"."kind" = 'lab'
  AND length(btrim("requests"."lab_name")) > 0
  AND "requests"."lab_name_key" = lower(btrim("requests"."lab_name"))
  AND length(btrim("requests"."suggested_by")) > 0
);

-- Undo 5
ALTER TABLE "models" RENAME COLUMN "retired_at" TO "deprecated_at";

-- Undo 4
ALTER TYPE "public"."fetch_trigger_reason" RENAME VALUE 'witness_disagreement' TO 'aggregator_disagreement';

-- Undo 3
ALTER TYPE "public"."model_alias_kind" RENAME VALUE 'witness_slug' TO 'aggregator_slug';

-- Undo 2
ALTER TYPE "public"."source_type" RENAME VALUE 'witness' TO 'aggregator';

-- Undo 1
ALTER TABLE "observation_items" ALTER COLUMN "review_status" SET DEFAULT 'flagged';
ALTER TYPE "public"."review_status" RENAME VALUE 'needs_review' TO 'flagged';
```
