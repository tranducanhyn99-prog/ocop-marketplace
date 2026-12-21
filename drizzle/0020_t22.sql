ALTER TABLE "catalog_product" ADD COLUMN "reviewState" text DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "catalog_product" ADD COLUMN "submittedAt" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "catalog_product" ADD COLUMN "reviewedAt" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "catalog_product" ADD COLUMN "feedback" text;--> statement-breakpoint
UPDATE catalog_product SET "reviewState"='approved' WHERE published IS NOT NULL;
