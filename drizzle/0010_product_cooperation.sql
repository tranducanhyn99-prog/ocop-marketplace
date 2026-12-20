CREATE TABLE "product_cooperation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product" uuid NOT NULL,
	"cooperative" uuid NOT NULL,
	"sender" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"originEvidence" text NOT NULL,
	"withdrawalBy" text,
	"stockPlan" text,
	"orderPlan" text,
	"changedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "product_cooperation" ADD CONSTRAINT "product_cooperation_product_catalog_product_id_fk" FOREIGN KEY ("product") REFERENCES "public"."catalog_product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_cooperation" ADD CONSTRAINT "product_cooperation_cooperative_mv_shop_id_fk" FOREIGN KEY ("cooperative") REFERENCES "public"."mv_shop"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "one_open_product_cooperation" ON "product_cooperation" USING btree ("product","cooperative") WHERE "product_cooperation"."status" in ('pending', 'active');