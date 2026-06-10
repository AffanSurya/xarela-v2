CREATE TYPE "public"."passive_income_status" AS ENUM('PAID_TO_WALLET', 'REINVESTED', 'HELD_IN_BROKER');--> statement-breakpoint
CREATE TYPE "public"."passive_income_type" AS ENUM('DIVIDEND', 'STAKING', 'INTEREST', 'OTHER');--> statement-breakpoint
CREATE TABLE "historical_net_worth" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"fiat_total" numeric(20, 2) DEFAULT '0' NOT NULL,
	"crypto_total" numeric(20, 2) DEFAULT '0' NOT NULL,
	"stock_total" numeric(20, 2) DEFAULT '0' NOT NULL,
	"grand_total" numeric(20, 2) DEFAULT '0' NOT NULL,
	"date" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "passive_income" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"asset_name" text NOT NULL,
	"type" "passive_income_type" NOT NULL,
	"amount" numeric(20, 4) NOT NULL,
	"currency" text DEFAULT 'IDR' NOT NULL,
	"status" "passive_income_status" NOT NULL,
	"date" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "to_wallet_id" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "monthly_budget_limit" numeric(12, 2) DEFAULT '5000000' NOT NULL;--> statement-breakpoint
ALTER TABLE "wallets" ADD COLUMN "currency" text DEFAULT 'IDR' NOT NULL;--> statement-breakpoint
ALTER TABLE "historical_net_worth" ADD CONSTRAINT "historical_net_worth_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "passive_income" ADD CONSTRAINT "passive_income_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_to_wallet_id_wallets_id_fk" FOREIGN KEY ("to_wallet_id") REFERENCES "public"."wallets"("id") ON DELETE cascade ON UPDATE no action;