CREATE TABLE "crypto_assets" (
	"id" text PRIMARY KEY NOT NULL,
	"connection_id" text NOT NULL,
	"symbol" text NOT NULL,
	"balance" numeric(36, 18) DEFAULT '0' NOT NULL,
	"fiat_value" numeric(20, 2) DEFAULT '0' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "crypto_connections" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"provider" text NOT NULL,
	"provider_name" text NOT NULL,
	"address" text,
	"api_key" text,
	"api_secret" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "crypto_assets" ADD CONSTRAINT "crypto_assets_connection_id_crypto_connections_id_fk" FOREIGN KEY ("connection_id") REFERENCES "public"."crypto_connections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "crypto_connections" ADD CONSTRAINT "crypto_connections_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;