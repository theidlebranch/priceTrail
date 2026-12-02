DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM review_items AS absence_row
    INNER JOIN review_items AS retirement_row
      ON absence_row.source_id = retirement_row.source_id
      AND absence_row.raw_slug = retirement_row.raw_slug
      AND absence_row.kind = 'absence'::review_item_kind
      AND retirement_row.kind = 'retirement'::review_item_kind
  ) THEN
    RAISE EXCEPTION 'review_items has the same source and slug as both absence and retirement';
  END IF;
END $$;--> statement-breakpoint
UPDATE "review_items" SET "kind" = 'retirement'::"review_item_kind" WHERE "kind" = 'absence'::"review_item_kind";--> statement-breakpoint
CREATE TYPE "public"."review_item_kind_new" AS ENUM('untracked_model', 'retirement');--> statement-breakpoint
ALTER TABLE "review_items" ALTER COLUMN "kind" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "review_items" ALTER COLUMN "kind" TYPE "review_item_kind_new" USING ("kind"::text::"review_item_kind_new");--> statement-breakpoint
ALTER TABLE "review_items" ALTER COLUMN "kind" SET DEFAULT 'untracked_model'::"review_item_kind_new";--> statement-breakpoint
DROP TYPE "public"."review_item_kind";--> statement-breakpoint
ALTER TYPE "public"."review_item_kind_new" RENAME TO "review_item_kind";