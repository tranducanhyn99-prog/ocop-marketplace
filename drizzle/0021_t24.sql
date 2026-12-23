CREATE TABLE "certificate_request" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product" uuid NOT NULL,
	"details" jsonb NOT NULL,
	"fileKey" text NOT NULL,
	"submitted" timestamp with time zone DEFAULT now() NOT NULL,
	"state" text DEFAULT 'pending' NOT NULL,
	"reason" text
);
--> statement-breakpoint
ALTER TABLE "product_oco_certificate" ADD COLUMN "superseded" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "catalog_product" ADD COLUMN "localApproval" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "certificate_request" ADD CONSTRAINT "certificate_request_product_catalog_product_id_fk" FOREIGN KEY ("product") REFERENCES "public"."catalog_product"("id") ON DELETE no action ON UPDATE no action;