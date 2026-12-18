CREATE TABLE "mv_event" (
	"id" serial PRIMARY KEY NOT NULL,
	"actor" uuid NOT NULL,
	"role" text NOT NULL,
	"target" text NOT NULL,
	"before" text NOT NULL,
	"after" text NOT NULL,
	"reason" text NOT NULL,
	"result" text DEFAULT 'success' NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mv_shop" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner" uuid NOT NULL,
	"registration" text NOT NULL,
	"application" integer NOT NULL,
	CONSTRAINT "mv_shop_owner_unique" UNIQUE("owner"),
	CONSTRAINT "mv_shop_registration_unique" UNIQUE("registration")
);
--> statement-breakpoint
ALTER TABLE "mv_event" ADD CONSTRAINT "mv_event_actor_mv_user_id_fk" FOREIGN KEY ("actor") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mv_shop" ADD CONSTRAINT "mv_shop_owner_mv_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mv_shop" ADD CONSTRAINT "mv_shop_application_seller_application_id_fk" FOREIGN KEY ("application") REFERENCES "public"."seller_application"("id") ON DELETE no action ON UPDATE no action;