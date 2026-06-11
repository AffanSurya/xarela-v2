CREATE TYPE "public"."debt_type" AS ENUM('PAYABLE', 'RECEIVABLE');--> statement-breakpoint
CREATE TABLE "debts" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"type" "debt_type" NOT NULL,
	"total_amount" numeric(20, 2) NOT NULL,
	"remaining_amount" numeric(20, 2) NOT NULL,
	"due_date" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "debts" ADD CONSTRAINT "debts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;