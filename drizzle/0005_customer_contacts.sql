CREATE TABLE "customer_address" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner" uuid NOT NULL,
	"category" text NOT NULL,
	"address" text NOT NULL,
	"isDefault" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "customer_phone" (
	"owner" uuid PRIMARY KEY NOT NULL,
	"phone" text NOT NULL,
	"codeHash" text,
	"expires" timestamp with time zone,
	"verifiedAt" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "customer_address" ADD CONSTRAINT "customer_address_owner_mv_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "customer_phone" ADD CONSTRAINT "customer_phone_owner_mv_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "one_default_customer_address" ON "customer_address" USING btree ("owner") WHERE "customer_address"."isDefault";