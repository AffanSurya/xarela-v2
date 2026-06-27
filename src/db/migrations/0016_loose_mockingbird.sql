CREATE TYPE "public"."mutual_fund_type" AS ENUM('PASAR_UANG', 'PENDAPATAN_TETAP', 'CAMPURAN', 'SAHAM', 'INDEX');--> statement-breakpoint
ALTER TYPE "public"."asset_type" ADD VALUE 'MUTUAL_FUND';--> statement-breakpoint
CREATE TABLE "mutual_fund_assets" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"fund_name" text NOT NULL,
	"manager_name" text,
	"fund_type" "mutual_fund_type" NOT NULL,
	"platform" text DEFAULT 'Bibit',
	"total_units" numeric(20, 4) DEFAULT '0' NOT NULL,
	"total_invested" numeric(20, 2) DEFAULT '0' NOT NULL,
	"current_nav" numeric(20, 4) DEFAULT '0' NOT NULL,
	"nav_date" timestamp,
	"currency" text DEFAULT 'IDR' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "historical_net_worth" ADD COLUMN "mutual_fund_total" numeric(20, 2) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "mutual_fund_assets" ADD CONSTRAINT "mutual_fund_assets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;