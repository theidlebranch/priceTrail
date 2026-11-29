ALTER TYPE "public"."review_status" RENAME VALUE 'flagged' TO 'needs_review';--> statement-breakpoint
ALTER TABLE "observation_items" ALTER COLUMN "review_status" SET DEFAULT 'needs_review';--> statement-breakpoint
ALTER TYPE "public"."source_type" RENAME VALUE 'aggregator' TO 'witness';--> statement-breakpoint
ALTER TYPE "public"."model_alias_kind" RENAME VALUE 'aggregator_slug' TO 'witness_slug';--> statement-breakpoint
ALTER TYPE "public"."fetch_trigger_reason" RENAME VALUE 'aggregator_disagreement' TO 'witness_disagreement';--> statement-breakpoint
ALTER TABLE "models" RENAME COLUMN "deprecated_at" TO "retired_at";--> statement-breakpoint
ALTER TABLE "requests" DROP CONSTRAINT "requests_lab_name_key_matches_name";--> statement-breakpoint
ALTER TABLE "requests" RENAME COLUMN "suggested_by" TO "requested_by";--> statement-breakpoint
ALTER TABLE "requests" RENAME COLUMN "suggested_at" TO "requested_at";--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_lab_name_key_matches_name" CHECK (
  "requests"."kind" = 'lab'
  AND length(btrim("requests"."lab_name")) > 0
  AND "requests"."lab_name_key" = lower(btrim("requests"."lab_name"))
  AND length(btrim("requests"."requested_by")) > 0
);--> statement-breakpoint
ALTER TYPE "public"."candidate_kind" RENAME VALUE 'new_name' TO 'untracked_model';--> statement-breakpoint
ALTER TYPE "public"."candidate_kind" RENAME VALUE 'gone' TO 'absence';--> statement-breakpoint
ALTER TABLE "candidate_models" ALTER COLUMN "kind" SET DEFAULT 'untracked_model';--> statement-breakpoint
ALTER TYPE "public"."candidate_status" RENAME TO "review_item_status";--> statement-breakpoint
ALTER TYPE "public"."candidate_kind" RENAME TO "review_item_kind";--> statement-breakpoint
ALTER TABLE "candidate_models" RENAME TO "review_items";--> statement-breakpoint
ALTER SEQUENCE "candidate_models_id_seq" RENAME TO "review_items_id_seq";--> statement-breakpoint
ALTER TABLE "review_items" RENAME CONSTRAINT "candidate_models_lab_id_labs_id_fk" TO "review_items_lab_id_labs_id_fk";--> statement-breakpoint
ALTER TABLE "review_items" RENAME CONSTRAINT "candidate_models_source_id_sources_id_fk" TO "review_items_source_id_sources_id_fk";--> statement-breakpoint
ALTER TABLE "review_items" RENAME CONSTRAINT "candidate_models_resolved_model_id_models_id_fk" TO "review_items_resolved_model_id_models_id_fk";--> statement-breakpoint
ALTER TABLE "review_items" RENAME CONSTRAINT "candidate_models_source_id_raw_slug_kind" TO "review_items_source_id_raw_slug_kind";--> statement-breakpoint
ALTER TABLE "verification_flags" RENAME COLUMN "aggregator_value" TO "witness_value";--> statement-breakpoint
ALTER TYPE "public"."verification_flag_resolution" RENAME TO "witness_disagreement_resolution";--> statement-breakpoint
ALTER TABLE "verification_flags" RENAME TO "witness_disagreements";--> statement-breakpoint
ALTER SEQUENCE "verification_flags_id_seq" RENAME TO "witness_disagreements_id_seq";--> statement-breakpoint
ALTER TABLE "witness_disagreements" RENAME CONSTRAINT "verification_flags_offering_id_offerings_id_fk" TO "witness_disagreements_offering_id_offerings_id_fk";--> statement-breakpoint
ALTER TABLE "witness_disagreements" RENAME CONSTRAINT "verification_flags_source_id_sources_id_fk" TO "witness_disagreements_source_id_sources_id_fk";
