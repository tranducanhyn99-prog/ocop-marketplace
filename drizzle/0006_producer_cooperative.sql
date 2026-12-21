CREATE TABLE "cooperative_record" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"producer" uuid NOT NULL,
	"cooperative" uuid NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"sender" text NOT NULL,
	"province" text,
	"address" text,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	"changed" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "production_site" (
	"producer" uuid PRIMARY KEY NOT NULL,
	"province" text NOT NULL,
	"address" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mv_shop" ADD COLUMN "activatedAt" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "mv_user" ADD COLUMN "producer" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "cooperative_record" ADD CONSTRAINT "cooperative_record_producer_mv_user_id_fk" FOREIGN KEY ("producer") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cooperative_record" ADD CONSTRAINT "cooperative_record_cooperative_mv_shop_id_fk" FOREIGN KEY ("cooperative") REFERENCES "public"."mv_shop"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_site" ADD CONSTRAINT "production_site_producer_mv_user_id_fk" FOREIGN KEY ("producer") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "one_active_cooperative" ON "cooperative_record" USING btree ("producer") WHERE "cooperative_record"."kind" = 'membership' and "cooperative_record"."status" = 'active';--> statement-breakpoint
CREATE UNIQUE INDEX "one_cooperative_consent" ON "cooperative_record" USING btree ("producer","cooperative") WHERE "cooperative_record"."kind" = 'consent';--> statement-breakpoint
CREATE UNIQUE INDEX "one_pending_cooperative_membership" ON "cooperative_record" USING btree ("producer","cooperative") WHERE "cooperative_record"."kind" = 'membership' and "cooperative_record"."status" = 'pending';