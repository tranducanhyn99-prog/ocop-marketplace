CREATE TABLE "customer_bookmark" (
	"owner" uuid NOT NULL,
	"target" uuid NOT NULL,
	"kind" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "product_question" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product" uuid NOT NULL,
	"owner" uuid NOT NULL,
	"body" text NOT NULL,
	"askedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"responder" uuid,
	"answer" text,
	"answeredAt" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "customer_bookmark" ADD CONSTRAINT "customer_bookmark_owner_mv_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_question" ADD CONSTRAINT "product_question_product_catalog_product_id_fk" FOREIGN KEY ("product") REFERENCES "public"."catalog_product"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_question" ADD CONSTRAINT "product_question_owner_mv_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_question" ADD CONSTRAINT "product_question_responder_mv_user_id_fk" FOREIGN KEY ("responder") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "unique_bookmark" ON "customer_bookmark" USING btree ("owner","target","kind");