CREATE TYPE "public"."mutual_fund_transaction_type" AS ENUM('BUY', 'SELL');--> statement-breakpoint
CREATE TABLE "mutual_fund_transactions" (
	"id" text PRIMARY KEY NOT NULL,
	"asset_id" text NOT NULL,
	"type" "mutual_fund_transaction_type" NOT NULL,
	"units" numeric(20, 4) NOT NULL,
	"price_per_unit" numeric(20, 4) NOT NULL,
	"fee_amount" numeric(20, 2) DEFAULT '0' NOT NULL,
	"total_amount" numeric(20, 2) NOT NULL,
	"date" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mutual_fund_transactions" ADD CONSTRAINT "mutual_fund_transactions_asset_id_mutual_fund_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."mutual_fund_assets"("id") ON DELETE cascade ON UPDATE no action;