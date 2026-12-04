-- 1. Add idempotency_key to admission_enquiries
ALTER TABLE "admission_enquiries"
  ADD COLUMN IF NOT EXISTS "idempotency_key" text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'admission_enquiries_idempotency_key_unique'
  ) THEN
    ALTER TABLE "admission_enquiries"
      ADD CONSTRAINT "admission_enquiries_idempotency_key_unique"
      UNIQUE ("idempotency_key");
  END IF;
END $$;

-- 2. Ensure formal UNIQUE constraints exist for composite foreign keys
DROP INDEX IF EXISTS "public"."crm_stage_school_id_uq";
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'crm_stage_school_id_uq'
  ) THEN
    ALTER TABLE "crm_stages"
      ADD CONSTRAINT "crm_stage_school_id_uq" UNIQUE ("school_id", "id");
  END IF;
END $$;

DROP INDEX IF EXISTS "public"."users_school_id_uq";
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'users_school_id_uq'
  ) THEN
    ALTER TABLE "users"
      ADD CONSTRAINT "users_school_id_uq" UNIQUE ("school_id", "id");
  END IF;
END $$;

DROP INDEX IF EXISTS "public"."enquiries_school_id_uq";
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'enquiries_school_id_uq'
  ) THEN
    ALTER TABLE "admission_enquiries"
      ADD CONSTRAINT "enquiries_school_id_uq" UNIQUE ("school_id", "id");
  END IF;
END $$;

-- 3. Create enquiry_logs & attach foreign keys AFTER parent UNIQUE constraints exist
CREATE TABLE IF NOT EXISTS "enquiry_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "school_id" uuid NOT NULL,
  "enquiry_id" uuid NOT NULL,
  "user_id" uuid,
  "action" text NOT NULL,
  "remark" text NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "enquiry_logs_enquiry_idx"
  ON "enquiry_logs" USING btree ("enquiry_id");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'enquiry_logs_school_id_schools_id_fk'
  ) THEN
    ALTER TABLE "enquiry_logs"
      ADD CONSTRAINT "enquiry_logs_school_id_schools_id_fk"
      FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id")
      ON DELETE cascade ON UPDATE no action;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'enquiry_logs_user_id_users_id_fk'
  ) THEN
    ALTER TABLE "enquiry_logs"
      ADD CONSTRAINT "enquiry_logs_user_id_users_id_fk"
      FOREIGN KEY ("user_id") REFERENCES "public"."users"("id")
      ON DELETE set null ON UPDATE no action;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'enquiry_logs_school_enquiry_fk'
  ) THEN
    ALTER TABLE "enquiry_logs"
      ADD CONSTRAINT "enquiry_logs_school_enquiry_fk"
      FOREIGN KEY ("school_id", "enquiry_id")
      REFERENCES "public"."admission_enquiries"("school_id", "id")
      ON DELETE cascade ON UPDATE no action;
  END IF;
END $$;