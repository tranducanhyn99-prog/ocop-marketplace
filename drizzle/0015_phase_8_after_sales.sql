CREATE TABLE "checkout_case" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order" uuid NOT NULL,
	"sku" uuid NOT NULL,
	"lot" uuid,
	"quantity" integer NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"reason" text NOT NULL,
	"evidence" jsonb,
	"response" text,
	"resolution" text,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"resolvedAt" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "checkout_refund" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order" uuid NOT NULL,
	"key" text NOT NULL,
	"method" text NOT NULL,
	"goods" integer NOT NULL,
	"shipping" integer NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"reason" text NOT NULL,
	"case" uuid,
	"settlementRef" text,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"completedAt" timestamp with time zone,
	"completedBy" uuid
);
--> statement-breakpoint
CREATE TABLE "checkout_shipped_lot" (
	"order" uuid NOT NULL,
	"lot" uuid NOT NULL,
	"sku" uuid NOT NULL,
	"quantity" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "checkout_order" ADD COLUMN "sellerConfirmedAt" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "checkout_order" ADD COLUMN "shippedAt" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "checkout_order" ADD COLUMN "deliveredAt" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "checkout_order" ADD COLUMN "tracking" text;--> statement-breakpoint
ALTER TABLE "checkout_order" ADD COLUMN "ocopSince" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "checkout_order" ADD COLUMN "ocopStage" text;--> statement-breakpoint
ALTER TABLE "checkout_case" ADD CONSTRAINT "checkout_case_order_checkout_order_id_fk" FOREIGN KEY ("order") REFERENCES "public"."checkout_order"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_case" ADD CONSTRAINT "checkout_case_sku_catalog_sku_id_fk" FOREIGN KEY ("sku") REFERENCES "public"."catalog_sku"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_case" ADD CONSTRAINT "checkout_case_lot_inventory_lot_id_fk" FOREIGN KEY ("lot") REFERENCES "public"."inventory_lot"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_refund" ADD CONSTRAINT "checkout_refund_order_checkout_order_id_fk" FOREIGN KEY ("order") REFERENCES "public"."checkout_order"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_refund" ADD CONSTRAINT "checkout_refund_case_checkout_case_id_fk" FOREIGN KEY ("case") REFERENCES "public"."checkout_case"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_refund" ADD CONSTRAINT "checkout_refund_completedBy_mv_user_id_fk" FOREIGN KEY ("completedBy") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_shipped_lot" ADD CONSTRAINT "checkout_shipped_lot_order_checkout_order_id_fk" FOREIGN KEY ("order") REFERENCES "public"."checkout_order"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_shipped_lot" ADD CONSTRAINT "checkout_shipped_lot_lot_inventory_lot_id_fk" FOREIGN KEY ("lot") REFERENCES "public"."inventory_lot"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_shipped_lot" ADD CONSTRAINT "checkout_shipped_lot_sku_catalog_sku_id_fk" FOREIGN KEY ("sku") REFERENCES "public"."catalog_sku"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "checkout_case_recalled_lot" ON "checkout_case" USING btree ("order","lot");--> statement-breakpoint
CREATE UNIQUE INDEX "checkout_refund_key" ON "checkout_refund" USING btree ("order","key");--> statement-breakpoint
CREATE UNIQUE INDEX "checkout_shipped_order_lot" ON "checkout_shipped_lot" USING btree ("order","lot");