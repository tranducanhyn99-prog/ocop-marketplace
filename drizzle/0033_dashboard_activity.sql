CREATE TABLE "dashboard_activity" (
	"id" serial PRIMARY KEY NOT NULL,
	"user" uuid,
	"lot" uuid,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mv_user" ADD COLUMN "registeredAt" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "dashboard_activity" ADD CONSTRAINT "dashboard_activity_user_mv_user_id_fk" FOREIGN KEY ("user") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dashboard_activity" ADD CONSTRAINT "dashboard_activity_lot_inventory_lot_id_fk" FOREIGN KEY ("lot") REFERENCES "public"."inventory_lot"("id") ON DELETE no action ON UPDATE no action;