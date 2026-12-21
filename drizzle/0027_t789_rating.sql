CREATE TABLE "purchase_rating" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order" uuid NOT NULL,
	"sku" uuid NOT NULL,
	"shop" uuid NOT NULL,
	"product" uuid NOT NULL,
	"stars" integer NOT NULL,
	"body" text NOT NULL,
	"images" jsonb NOT NULL,
	"created" timestamp with time zone DEFAULT now() NOT NULL,
	"edited" timestamp with time zone,
	"original" jsonb,
	"reply" text,
	"report" text,
	"hidden" text
);
--> statement-breakpoint
ALTER TABLE "purchase_rating" ADD CONSTRAINT "purchase_rating_order_checkout_order_id_fk" FOREIGN KEY ("order") REFERENCES "public"."checkout_order"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_rating" ADD CONSTRAINT "purchase_rating_sku_catalog_sku_id_fk" FOREIGN KEY ("sku") REFERENCES "public"."catalog_sku"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_rating" ADD CONSTRAINT "purchase_rating_shop_mv_shop_id_fk" FOREIGN KEY ("shop") REFERENCES "public"."mv_shop"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "purchase_rating" ADD CONSTRAINT "purchase_rating_product_catalog_product_id_fk" FOREIGN KEY ("product") REFERENCES "public"."catalog_product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "rating_per_purchase" ON "purchase_rating" USING btree ("order","sku");