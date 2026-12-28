CREATE TABLE "editorial_content" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"revision" uuid DEFAULT gen_random_uuid() NOT NULL,
	"draft" jsonb NOT NULL,
	"approved" boolean DEFAULT false NOT NULL,
	"published" jsonb,
	"publishedAt" timestamp with time zone
);
