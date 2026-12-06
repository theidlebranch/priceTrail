CREATE TYPE "public"."price_report_status" AS ENUM('pending', 'accepted', 'declined');--> statement-breakpoint
CREATE TABLE "price_reports" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "price_reports_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"price_version_id" bigint NOT NULL,
	"note" text NOT NULL,
	"requested_by" text NOT NULL,
	"requested_at" timestamp with time zone NOT NULL,
	"status" "price_report_status" DEFAULT 'pending' NOT NULL,
	"reviewed_by" text,
	"reviewed_at" timestamp with time zone,
	"review_note" text,
	CONSTRAINT "price_reports_note_present" CHECK (length(btrim("price_reports"."note")) > 0 AND length(btrim("price_reports"."requested_by")) > 0),
	CONSTRAINT "price_reports_decision_matches_status" CHECK (("price_reports"."status" = 'pending' AND "price_reports"."reviewed_by" IS NULL AND "price_reports"."reviewed_at" IS NULL AND "price_reports"."review_note" IS NULL) OR ("price_reports"."status" <> 'pending' AND "price_reports"."reviewed_by" IS NOT NULL AND "price_reports"."reviewed_at" IS NOT NULL AND "price_reports"."review_note" IS NOT NULL AND length(btrim("price_reports"."review_note")) > 0))
);
--> statement-breakpoint
ALTER TABLE "price_reports" ADD CONSTRAINT "price_reports_price_version_id_price_versions_id_fk" FOREIGN KEY ("price_version_id") REFERENCES "public"."price_versions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "price_reports_one_pending_version" ON "price_reports" USING btree ("price_version_id") WHERE "price_reports"."status" = 'pending';
