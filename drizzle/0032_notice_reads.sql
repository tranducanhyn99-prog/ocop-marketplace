CREATE TABLE "notice_read" (
	"owner" uuid NOT NULL,
	"key" text NOT NULL,
	"readAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notice_read" ADD CONSTRAINT "notice_read_owner_mv_user_id_fk" FOREIGN KEY ("owner") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "notice_read_once" ON "notice_read" USING btree ("owner","key");