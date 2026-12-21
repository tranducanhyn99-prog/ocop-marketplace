CREATE TABLE "production_step" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"lot" uuid NOT NULL,
	"producer" uuid NOT NULL,
	"actor" uuid NOT NULL,
	"day" text NOT NULL,
	"made" text NOT NULL,
	"description" text NOT NULL,
	"region" text NOT NULL,
	"alias" text NOT NULL,
	"fileKey" text NOT NULL,
	"assisted" boolean NOT NULL,
	"visible" boolean NOT NULL,
	"state" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "production_step" ADD CONSTRAINT "production_step_lot_inventory_lot_id_fk" FOREIGN KEY ("lot") REFERENCES "public"."inventory_lot"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_step" ADD CONSTRAINT "production_step_producer_mv_user_id_fk" FOREIGN KEY ("producer") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "production_step" ADD CONSTRAINT "production_step_actor_mv_user_id_fk" FOREIGN KEY ("actor") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;