CREATE TABLE "inventory_lot" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sku" uuid NOT NULL,
	"code" text NOT NULL,
	"quantity" integer NOT NULL,
	"receivedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"expiresAt" timestamp with time zone,
	"isolated" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "inventory_lot" ADD CONSTRAINT "inventory_lot_sku_catalog_sku_id_fk" FOREIGN KEY ("sku") REFERENCES "public"."catalog_sku"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "inventory_lot_sku_code" ON "inventory_lot" USING btree ("sku","code");