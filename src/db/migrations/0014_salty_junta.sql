CREATE TYPE "public"."alert_condition" AS ENUM('ABOVE', 'BELOW');--> statement-breakpoint
CREATE TYPE "public"."asset_type" AS ENUM('CRYPTO', 'STOCK');--> statement-breakpoint
CREATE TABLE "price_alerts" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"asset_type" "asset_type" NOT NULL,
	"symbol" text NOT NULL,
	"target_price" numeric(20, 8) NOT NULL,
	"condition" "alert_condition" NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"triggered_at" timestamp
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "has_completed_onboarding" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "price_alerts" ADD CONSTRAINT "price_alerts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;