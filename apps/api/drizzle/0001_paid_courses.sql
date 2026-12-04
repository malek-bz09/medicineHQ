CREATE TABLE "course_access_grants" (
	"user_id" text NOT NULL,
	"course_id" uuid NOT NULL,
	"granted_by" text,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "course_access_grants_user_id_course_id_pk" PRIMARY KEY("user_id","course_id")
);
--> statement-breakpoint
ALTER TABLE "course_access_grants" ADD CONSTRAINT "course_access_grants_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_access_grants" ADD CONSTRAINT "course_access_grants_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "course_access_grants" ADD CONSTRAINT "course_access_grants_granted_by_user_id_fk" FOREIGN KEY ("granted_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "course_access_grants_course_idx" ON "course_access_grants" USING btree ("course_id");--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_price_non_negative" CHECK ("courses"."price_dzd" >= 0);--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_practical_requires_price" CHECK ("courses"."category" <> 'practical' or "courses"."price_dzd" > 0);--> statement-breakpoint
ALTER TABLE "courses" ADD CONSTRAINT "courses_playlist_import_free" CHECK ("courses"."source" <> 'youtube_playlist' or "courses"."price_dzd" = 0);