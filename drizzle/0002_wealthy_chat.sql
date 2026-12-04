ALTER TABLE "schools" ADD COLUMN "disclosure_info" jsonb DEFAULT '{}'::jsonb;--> statement-breakpoint
ALTER TABLE "schools" DROP COLUMN "disclosureInfo";