CREATE TYPE "public"."stock_transaction_type" AS ENUM('BUY', 'SELL', 'SPLIT', 'REVERSE_SPLIT');--> statement-breakpoint
ALTER TYPE "public"."mutual_fund_transaction_type" ADD VALUE 'SPLIT';--> statement-breakpoint
ALTER TYPE "public"."mutual_fund_transaction_type" ADD VALUE 'REVERSE_SPLIT';--> statement-breakpoint
CREATE TABLE "stock_transactions" (
	"id" text PRIMARY KEY NOT NULL,
	"asset_id" text NOT NULL,
	"type" "stock_transaction_type" NOT NULL,
	"shares" numeric(20, 4) NOT NULL,
	"price_per_share" numeric(20, 4) NOT NULL,
	"fee_amount" numeric(20, 2) DEFAULT '0' NOT NULL,
	"total_amount" numeric(20, 2) NOT NULL,
	"realized_pnl" numeric(20, 2),
	"date" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mutual_fund_assets" ADD COLUMN "fund_code" text;--> statement-breakpoint
ALTER TABLE "mutual_fund_transactions" ADD COLUMN "realized_pnl" numeric(20, 2);--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "is_planned_purchase" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "savings_goal_id" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "budget_reset_day" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "stock_transactions" ADD CONSTRAINT "stock_transactions_asset_id_stock_assets_id_fk" FOREIGN KEY ("asset_id") REFERENCES "public"."stock_assets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_savings_goal_id_savings_goals_id_fk" FOREIGN KEY ("savings_goal_id") REFERENCES "public"."savings_goals"("id") ON DELETE set null ON UPDATE no action;