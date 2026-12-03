CREATE TYPE "public"."lead_source" AS ENUM('website', 'whatsapp', 'walk_in', 'call', 'referral');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('super_admin', 'school_admin', 'clerk', 'counselor');--> statement-breakpoint
CREATE TABLE "achievements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"group_label" text NOT NULL,
	"session" text NOT NULL,
	"student_name" text NOT NULL,
	"score_or_title" text NOT NULL,
	"rank_badge" text,
	"image_url" text,
	"display_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admission_enquiries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"stage_id" uuid,
	"assigned_to" uuid,
	"student_name" text NOT NULL,
	"parent_name" text NOT NULL,
	"phone" text NOT NULL,
	"class_applying_for" text NOT NULL,
	"source" "lead_source" DEFAULT 'website' NOT NULL,
	"next_follow_up_at" timestamp,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crm_stages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"name" text NOT NULL,
	"position" integer NOT NULL,
	"is_final" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "disclosure_docs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"code" text NOT NULL,
	"title" text NOT NULL,
	"file_url" text NOT NULL,
	"file_size_label" text,
	"display_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enquiry_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"enquiry_id" uuid NOT NULL,
	"user_id" uuid,
	"action" text NOT NULL,
	"remark" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gallery_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"title" text NOT NULL,
	"category" text DEFAULT 'Events' NOT NULL,
	"event_date" text,
	"image_url" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"title" text NOT NULL,
	"category" text DEFAULT 'General' NOT NULL,
	"notice_date" text NOT NULL,
	"attachment_url" text,
	"is_published" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "schools" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"custom_domain" text,
	"logo_url" text,
	"phone" text,
	"email" text,
	"whatsapp" text,
	"address" text,
	"marquee_text" text,
	"timings" jsonb DEFAULT '{}'::jsonb,
	"theme_config" jsonb NOT NULL,
	"enabled_modules" jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tc_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid NOT NULL,
	"tc_number" text NOT NULL,
	"admission_no" text NOT NULL,
	"student_name" text NOT NULL,
	"father_name" text NOT NULL,
	"class_last_studied" text NOT NULL,
	"issue_date" text NOT NULL,
	"file_url" text,
	"is_verified" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" uuid,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" "user_role" DEFAULT 'clerk' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE UNIQUE INDEX "crm_stage_school_position_idx" ON "crm_stages" USING btree ("school_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "crm_stage_school_id_uq" ON "crm_stages" USING btree ("school_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "users_school_id_uq" ON "users" USING btree ("school_id","id");
CREATE UNIQUE INDEX "enquiries_school_id_uq" ON "admission_enquiries" USING btree ("school_id","id");--> statement-breakpoint
ALTER TABLE "achievements" ADD CONSTRAINT "achievements_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admission_enquiries" ADD CONSTRAINT "admission_enquiries_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admission_enquiries" ADD CONSTRAINT "enquiries_school_stage_fk" FOREIGN KEY ("school_id","stage_id") REFERENCES "public"."crm_stages"("school_id","id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admission_enquiries" ADD CONSTRAINT "enquiries_school_assignee_fk" FOREIGN KEY ("school_id","assigned_to") REFERENCES "public"."users"("school_id","id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crm_stages" ADD CONSTRAINT "crm_stages_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "disclosure_docs" ADD CONSTRAINT "disclosure_docs_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiry_logs" ADD CONSTRAINT "enquiry_logs_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiry_logs" ADD CONSTRAINT "enquiry_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enquiry_logs" ADD CONSTRAINT "enquiry_logs_school_enquiry_fk" FOREIGN KEY ("school_id","enquiry_id") REFERENCES "public"."admission_enquiries"("school_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gallery_items" ADD CONSTRAINT "gallery_items_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notices" ADD CONSTRAINT "notices_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tc_records" ADD CONSTRAINT "tc_records_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "achievements_school_group_idx" ON "achievements" USING btree ("school_id","group_label");--> statement-breakpoint
CREATE INDEX "enquiries_school_stage_idx" ON "admission_enquiries" USING btree ("school_id","stage_id");--> statement-breakpoint
CREATE INDEX "enquiries_followup_idx" ON "admission_enquiries" USING btree ("school_id","next_follow_up_at");--> statement-breakpoint
CREATE INDEX "disclosure_school_idx" ON "disclosure_docs" USING btree ("school_id");--> statement-breakpoint
CREATE INDEX "enquiry_logs_enquiry_idx" ON "enquiry_logs" USING btree ("enquiry_id");--> statement-breakpoint
CREATE INDEX "gallery_school_cat_idx" ON "gallery_items" USING btree ("school_id","category");--> statement-breakpoint
CREATE INDEX "notices_school_pub_idx" ON "notices" USING btree ("school_id","is_published");--> statement-breakpoint
CREATE UNIQUE INDEX "schools_slug_idx" ON "schools" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "schools_domain_idx" ON "schools" USING btree ("custom_domain");--> statement-breakpoint
CREATE UNIQUE INDEX "tc_school_number_idx" ON "tc_records" USING btree ("school_id","tc_number");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "users_school_idx" ON "users" USING btree ("school_id");--> statement-breakpoint