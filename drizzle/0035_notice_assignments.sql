CREATE TABLE "notice_assignment" (
	"key" text PRIMARY KEY NOT NULL,
	"owner" uuid NOT NULL,
	"role" text NOT NULL,
	"claimedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notice_assignment" ADD CONSTRAINT "notice_assignment_owner_mv_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;