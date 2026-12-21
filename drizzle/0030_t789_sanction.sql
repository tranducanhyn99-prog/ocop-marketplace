CREATE TABLE "moderation_rule" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"value" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sanction_order" (
	"sanction" uuid NOT NULL,
	"order" uuid NOT NULL,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "sanction" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop" uuid NOT NULL,
	"product" uuid NOT NULL,
	"severity" text NOT NULL,
	"measure" text NOT NULL,
	"reason" text NOT NULL,
	"evidence" text NOT NULL,
	"file" jsonb,
	"state" text DEFAULT 'open' NOT NULL,
	"explanation" text,
	"attachment" jsonb,
	"decision" text,
	"created" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sanction_order" ADD CONSTRAINT "sanction_order_sanction_sanction_id_fk" FOREIGN KEY ("sanction") REFERENCES "public"."sanction"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sanction_order" ADD CONSTRAINT "sanction_order_order_checkout_order_id_fk" FOREIGN KEY ("order") REFERENCES "public"."checkout_order"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sanction" ADD CONSTRAINT "sanction_shop_mv_shop_id_fk" FOREIGN KEY ("shop") REFERENCES "public"."mv_shop"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sanction" ADD CONSTRAINT "sanction_product_catalog_product_id_fk" FOREIGN KEY ("product") REFERENCES "public"."catalog_product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "sanction_order_once" ON "sanction_order" USING btree ("sanction","order");