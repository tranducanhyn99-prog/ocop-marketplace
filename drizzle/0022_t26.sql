ALTER TABLE "shop_delivery_route" ADD COLUMN "pickup" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "shop_delivery_route" ADD COLUMN "freshFee" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "shop_delivery_route" ADD COLUMN "fragileFee" integer DEFAULT 0 NOT NULL;