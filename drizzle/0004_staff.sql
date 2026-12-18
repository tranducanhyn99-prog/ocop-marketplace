CREATE TABLE "shop_invitation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shop" uuid NOT NULL,
	"member" uuid NOT NULL,
	"role" text NOT NULL,
	"status" text NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shop_invitation" ADD CONSTRAINT "shop_invitation_shop_mv_shop_id_fk" FOREIGN KEY ("shop") REFERENCES "public"."mv_shop"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shop_invitation" ADD CONSTRAINT "shop_invitation_member_mv_user_id_fk" FOREIGN KEY ("member") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "one_active_shop" ON "shop_invitation" USING btree ("member") WHERE "shop_invitation"."status" = 'active';