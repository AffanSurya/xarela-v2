CREATE TYPE "public"."goal_type" AS ENUM('USER', 'SYSTEM');--> statement-breakpoint
CREATE TYPE "public"."obligation_type" AS ENUM('DISCRETIONARY', 'MANDATORY', 'TAX');--> statement-breakpoint
CREATE TYPE "public"."risk_profile" AS ENUM('CONSERVATIVE', 'MODERATE', 'AGGRESSIVE');--> statement-breakpoint
ALTER TABLE "savings_goals" ADD COLUMN "linked_wallet_id" text;--> statement-breakpoint
ALTER TABLE "savings_goals" ADD COLUMN "goal_type" "goal_type" DEFAULT 'USER' NOT NULL;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD COLUMN "obligation_type" "obligation_type" DEFAULT 'DISCRETIONARY' NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "risk_profile" "risk_profile" DEFAULT 'MODERATE' NOT NULL;--> statement-breakpoint
ALTER TABLE "wallets" ADD COLUMN "is_liquid" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "savings_goals" ADD CONSTRAINT "savings_goals_linked_wallet_id_wallets_id_fk" FOREIGN KEY ("linked_wallet_id") REFERENCES "public"."wallets"("id") ON DELETE set null ON UPDATE no action;