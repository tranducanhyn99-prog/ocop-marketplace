CREATE TABLE "dispatch_event" (
	"id" serial PRIMARY KEY NOT NULL,
	"order" uuid NOT NULL,
	"key" text NOT NULL,
	"kind" text NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"message" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "dispatch_event" ADD CONSTRAINT "dispatch_event_order_checkout_order_id_fk" FOREIGN KEY ("order") REFERENCES "public"."checkout_order"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "dispatch_once" ON "dispatch_event" USING btree ("order","key");