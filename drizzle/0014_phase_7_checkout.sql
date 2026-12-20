CREATE TABLE "checkout_batch" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner" uuid NOT NULL,
	"key" uuid NOT NULL,
	"request" text NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "checkout_hold" (
	"order" uuid NOT NULL,
	"lot" uuid NOT NULL,
	"quantity" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "checkout_order" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch" uuid NOT NULL,
	"shop" uuid NOT NULL,
	"payment" uuid,
	"snapshot" jsonb NOT NULL,
	"total" integer NOT NULL,
	"status" text NOT NULL,
	"captured" integer DEFAULT 0 NOT NULL,
	"reviewAmount" integer DEFAULT 0 NOT NULL,
	"expiresAt" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "checkout_payment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"batch" uuid NOT NULL,
	"method" text NOT NULL,
	"amount" integer NOT NULL,
	"expiresAt" timestamp with time zone NOT NULL,
	"receivedAt" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "checkout_batch" ADD CONSTRAINT "checkout_batch_owner_mv_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_hold" ADD CONSTRAINT "checkout_hold_order_checkout_order_id_fk" FOREIGN KEY ("order") REFERENCES "public"."checkout_order"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_hold" ADD CONSTRAINT "checkout_hold_lot_inventory_lot_id_fk" FOREIGN KEY ("lot") REFERENCES "public"."inventory_lot"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_order" ADD CONSTRAINT "checkout_order_batch_checkout_batch_id_fk" FOREIGN KEY ("batch") REFERENCES "public"."checkout_batch"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_order" ADD CONSTRAINT "checkout_order_shop_mv_shop_id_fk" FOREIGN KEY ("shop") REFERENCES "public"."mv_shop"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_order" ADD CONSTRAINT "checkout_order_payment_checkout_payment_id_fk" FOREIGN KEY ("payment") REFERENCES "public"."checkout_payment"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_payment" ADD CONSTRAINT "checkout_payment_batch_checkout_batch_id_fk" FOREIGN KEY ("batch") REFERENCES "public"."checkout_batch"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "checkout_owner_key" ON "checkout_batch" USING btree ("owner","key");--> statement-breakpoint
CREATE UNIQUE INDEX "checkout_hold_lot_order" ON "checkout_hold" USING btree ("lot","order");