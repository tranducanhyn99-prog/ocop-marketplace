CREATE TABLE "product_oco_certificate" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product" uuid NOT NULL,
	"certificate" text NOT NULL,
	"stars" integer NOT NULL,
	"startsAt" timestamp with time zone NOT NULL,
	"expiresAt" timestamp with time zone NOT NULL,
	"revoked" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "product_oco_certificate" ADD CONSTRAINT "product_oco_certificate_product_catalog_product_id_fk" FOREIGN KEY ("product") REFERENCES "public"."catalog_product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "product_oco_certificate_reference" ON "product_oco_certificate" USING btree ("product","certificate");