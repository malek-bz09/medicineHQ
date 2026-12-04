ALTER TYPE "public"."lesson_type" ADD VALUE 'video' BEFORE 'slides';--> statement-breakpoint
ALTER TYPE "public"."lesson_type" ADD VALUE 'link' BEFORE 'qcm';--> statement-breakpoint
ALTER TABLE "lessons" ADD COLUMN "description" text;--> statement-breakpoint
ALTER TABLE "lessons" ADD COLUMN "external_url" text;--> statement-breakpoint
ALTER TABLE "modules" ADD COLUMN "description" text;