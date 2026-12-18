CREATE TABLE "seller_application" (
	"id" serial PRIMARY KEY NOT NULL,
	"owner" uuid NOT NULL,
	"state" text NOT NULL,
	"profile" jsonb NOT NULL,
	"files" jsonb NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	"reason" text
);
--> statement-breakpoint
ALTER TABLE "seller_application" ADD CONSTRAINT "seller_application_owner_mv_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;