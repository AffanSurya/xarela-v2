CREATE TYPE "public"."wallet_role" AS ENUM('VIEWER', 'EDITOR');--> statement-breakpoint
CREATE TABLE "wallet_invites" (
	"id" text PRIMARY KEY NOT NULL,
	"wallet_id" text NOT NULL,
	"token" text NOT NULL,
	"role" "wallet_role" DEFAULT 'VIEWER' NOT NULL,
	"expires_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "wallet_invites_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "wallet_shares" (
	"id" text PRIMARY KEY NOT NULL,
	"wallet_id" text NOT NULL,
	"shared_with_user_id" text NOT NULL,
	"role" "wallet_role" DEFAULT 'VIEWER' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "wallet_invites" ADD CONSTRAINT "wallet_invites_wallet_id_wallets_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_shares" ADD CONSTRAINT "wallet_shares_wallet_id_wallets_id_fk" FOREIGN KEY ("wallet_id") REFERENCES "public"."wallets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_shares" ADD CONSTRAINT "wallet_shares_shared_with_user_id_users_id_fk" FOREIGN KEY ("shared_with_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;