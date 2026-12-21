CREATE TABLE "product_duplicate_decision" (
	"left" uuid NOT NULL,
	"right" uuid NOT NULL,
	"equivalent" boolean NOT NULL
);
--> statement-breakpoint
ALTER TABLE "catalog_product" ADD COLUMN "salesPaused" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "product_duplicate_decision" ADD CONSTRAINT "product_duplicate_decision_left_catalog_product_id_fk" FOREIGN KEY ("left") REFERENCES "public"."catalog_product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_duplicate_decision" ADD CONSTRAINT "product_duplicate_decision_right_catalog_product_id_fk" FOREIGN KEY ("right") REFERENCES "public"."catalog_product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "unique_product_duplicate_pair" ON "product_duplicate_decision" USING btree ("left","right");