CREATE TABLE "catalog_sku" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product" uuid NOT NULL,
	"shop" uuid NOT NULL,
	"code" text NOT NULL,
	"price" integer NOT NULL,
	"package" text NOT NULL,
	"grams" integer NOT NULL,
	"photo" text
);
--> statement-breakpoint
CREATE TABLE "catalog_product" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop" uuid NOT NULL,
	"producer" uuid NOT NULL,
	"draft" jsonb NOT NULL,
	"published" jsonb,
	"confirmed" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "catalog_sku" ADD CONSTRAINT "catalog_sku_product_catalog_product_id_fk" FOREIGN KEY ("product") REFERENCES "public"."catalog_product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_sku" ADD CONSTRAINT "catalog_sku_shop_mv_shop_id_fk" FOREIGN KEY ("shop") REFERENCES "public"."mv_shop"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_product" ADD CONSTRAINT "catalog_product_shop_mv_shop_id_fk" FOREIGN KEY ("shop") REFERENCES "public"."mv_shop"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_product" ADD CONSTRAINT "catalog_product_producer_mv_user_id_fk" FOREIGN KEY ("producer") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "catalog_sku_shop_code" ON "catalog_sku" USING btree ("shop","code");