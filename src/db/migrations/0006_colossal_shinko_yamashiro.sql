CREATE TABLE "stock_assets" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"broker_name" text,
	"ticker" text NOT NULL,
	"shares" numeric(20, 4) DEFAULT '0' NOT NULL,
	"average_buy_price" numeric(20, 4) DEFAULT '0' NOT NULL,
	"current_price" numeric(20, 4) DEFAULT '0' NOT NULL,
	"currency" text DEFAULT 'IDR' NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "stock_assets" ADD CONSTRAINT "stock_assets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;