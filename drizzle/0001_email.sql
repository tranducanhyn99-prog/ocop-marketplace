CREATE TABLE "mv_key" (
	"digest" text PRIMARY KEY NOT NULL,
	"userId" uuid NOT NULL,
	"kind" text NOT NULL,
	"expires" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mv_user" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"email" text NOT NULL,
	"password" text,
	"verified" boolean DEFAULT false NOT NULL,
	"google" text,
	"platform" text,
	CONSTRAINT "mv_user_email_unique" UNIQUE("email"),
	CONSTRAINT "mv_user_google_unique" UNIQUE("google")
);
--> statement-breakpoint
ALTER TABLE "mv_key" ADD CONSTRAINT "mv_key_userId_mv_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;