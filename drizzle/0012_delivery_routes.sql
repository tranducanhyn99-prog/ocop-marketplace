CREATE TABLE "shop_delivery_route" (
	"shop" uuid NOT NULL,
	"province" text NOT NULL,
	"service" text NOT NULL,
	"hours" integer NOT NULL,
	"baseFee" integer NOT NULL,
	"feePerKg" integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shop_delivery_route" ADD CONSTRAINT "shop_delivery_route_shop_mv_shop_id_fk" FOREIGN KEY ("shop") REFERENCES "public"."mv_shop"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "shop_delivery_destination_service" ON "shop_delivery_route" USING btree ("shop","province","service");