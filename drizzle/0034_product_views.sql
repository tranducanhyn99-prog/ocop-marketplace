CREATE TABLE "product_view" (
	"id" uuid PRIMARY KEY NOT NULL,
	"product" uuid NOT NULL,
	"shop" uuid NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "product_view" ADD CONSTRAINT "product_view_product_catalog_product_id_fk" FOREIGN KEY ("product") REFERENCES "public"."catalog_product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_view" ADD CONSTRAINT "product_view_shop_mv_shop_id_fk" FOREIGN KEY ("shop") REFERENCES "public"."mv_shop"("id") ON DELETE no action ON UPDATE no action;