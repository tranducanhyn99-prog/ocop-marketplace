CREATE TABLE "settlement_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cutoff" text NOT NULL,
	"shop" uuid NOT NULL,
	"order" uuid NOT NULL,
	"key" text NOT NULL,
	"refund" uuid,
	"original" uuid,
	"goods" integer NOT NULL,
	"commission" integer NOT NULL,
	"net" integer NOT NULL,
	CONSTRAINT "settlement_item_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "settlement_payout" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"cutoff" text NOT NULL,
	"shop" uuid NOT NULL,
	"opening" integer NOT NULL,
	"net" integer NOT NULL,
	"paid" integer NOT NULL,
	"carry" integer NOT NULL,
	"paidAt" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "settlement_period" (
	"cutoff" text PRIMARY KEY NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "checkout_order" ADD COLUMN "completedAt" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "inventory_lot" ADD COLUMN "producer" uuid;--> statement-breakpoint
ALTER TABLE "inventory_lot" ADD COLUMN "receivedQuantity" integer;--> statement-breakpoint
ALTER TABLE "checkout_shipped_lot" ADD COLUMN "producer" uuid;--> statement-breakpoint
ALTER TABLE "settlement_item" ADD CONSTRAINT "settlement_item_cutoff_settlement_period_cutoff_fk" FOREIGN KEY ("cutoff") REFERENCES "public"."settlement_period"("cutoff") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement_item" ADD CONSTRAINT "settlement_item_shop_mv_shop_id_fk" FOREIGN KEY ("shop") REFERENCES "public"."mv_shop"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement_item" ADD CONSTRAINT "settlement_item_order_checkout_order_id_fk" FOREIGN KEY ("order") REFERENCES "public"."checkout_order"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement_item" ADD CONSTRAINT "settlement_item_refund_checkout_refund_id_fk" FOREIGN KEY ("refund") REFERENCES "public"."checkout_refund"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement_payout" ADD CONSTRAINT "settlement_payout_cutoff_settlement_period_cutoff_fk" FOREIGN KEY ("cutoff") REFERENCES "public"."settlement_period"("cutoff") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "settlement_payout" ADD CONSTRAINT "settlement_payout_shop_mv_shop_id_fk" FOREIGN KEY ("shop") REFERENCES "public"."mv_shop"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "settlement_payout_period_shop" ON "settlement_payout" USING btree ("cutoff","shop");--> statement-breakpoint
ALTER TABLE "inventory_lot" ADD CONSTRAINT "inventory_lot_producer_mv_user_id_fk" FOREIGN KEY ("producer") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_shipped_lot" ADD CONSTRAINT "checkout_shipped_lot_producer_mv_user_id_fk" FOREIGN KEY ("producer") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;