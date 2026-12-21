CREATE TABLE "catalog_category" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"parent" uuid,
	"rank" integer DEFAULT 0 NOT NULL,
	"state" text DEFAULT 'active' NOT NULL,
	"author" uuid,
	CONSTRAINT "catalog_category_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "catalog_category" ADD CONSTRAINT "catalog_category_author_mv_user_id_fk" FOREIGN KEY ("author") REFERENCES "public"."mv_user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
INSERT INTO catalog_category(name, rank) VALUES ('Nông sản',1),('Thực phẩm chế biến',2),('Đồ uống',3),('Dược liệu và chăm sóc cá nhân',4),('Thủ công',5),('Quà tặng',6);
