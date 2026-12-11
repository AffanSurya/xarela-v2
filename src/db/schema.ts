import {
  timestamp,
  pgTable,
  text,
  primaryKey,
  integer,
  pgEnum,
  boolean,
  numeric,
  check,
  unique,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import type { AdapterAccount } from "@auth/core/adapters";

export const riskProfileEnum = pgEnum("risk_profile", ["CONSERVATIVE", "MODERATE", "AGGRESSIVE"]);

export const users = pgTable("users", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").notNull(),
  password: text("password"),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  currency: text("currency").default("IDR").notNull(),
  language: text("language").default("en").notNull(),
  monthlyBudgetLimit: numeric("monthly_budget_limit", { precision: 12, scale: 2 }).default("5000000").notNull(),
  hasCompletedOnboarding: boolean("has_completed_onboarding").default(false).notNull(),
  riskProfile: riskProfileEnum("risk_profile").default("MODERATE").notNull(),
  budgetResetDay: integer("budget_reset_day").default(1).notNull(),
});

export const accounts = pgTable(
  "accounts",
  {
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").$type<AdapterAccount["type"]>().notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => ({
    compoundKey: primaryKey({
      columns: [account.provider, account.providerAccountId],
    }),
  })
);

export const sessions = pgTable("sessions", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationTokens",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (vt) => ({
    compoundKey: primaryKey({ columns: [vt.identifier, vt.token] }),
  })
);

export const transactionTypeEnum = pgEnum("transaction_type", ["INCOME", "EXPENSE", "TRANSFER"]);
export const categoryTypeEnum = pgEnum("category_type", ["INCOME", "EXPENSE"]);

export const wallets = pgTable(
  "wallets",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    currency: text("currency").default("IDR").notNull(),
    balance: numeric("balance", { precision: 12, scale: 2 }).default("0").notNull(),
    isDefault: boolean("is_default").default(false).notNull(),
    isLiquid: boolean("is_liquid").default(true).notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    balanceCheck: check("balance_check", sql`${table.balance} >= 0`),
  })
);

export const categories = pgTable("categories", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: categoryTypeEnum("type").notNull(),
  icon: text("icon"),
});

export const categoryBudgets = pgTable(
  "category_budgets",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    budgetLimit: numeric("budget_limit", { precision: 12, scale: 2 }).notNull(),
  },
  (table) => ({
    uniqueUserCategory: unique("category_budgets_user_category_unique").on(table.userId, table.categoryId),
  })
);

export const transactions = pgTable(
  "transactions",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    walletId: text("wallet_id")
      .notNull()
      .references(() => wallets.id, { onDelete: "cascade" }),
    toWalletId: text("to_wallet_id").references(() => wallets.id, { onDelete: "cascade" }),
    categoryId: text("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
    type: transactionTypeEnum("type").notNull(),
    transferFlow: text("transfer_flow"), // "IN" or "OUT" for TRANSFER types
    isPlannedPurchase: boolean("is_planned_purchase").default(false).notNull(),
    savingsGoalId: text("savings_goal_id").references(() => savingsGoals.id, {
      onDelete: "set null",
    }),
    description: text("description"),
    date: timestamp("date").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    amountCheck: check("amount_check", sql`${table.amount} > 0`),
  })
);

export const obligationTypeEnum = pgEnum("obligation_type", ["DISCRETIONARY", "MANDATORY", "TAX"]);

export const subscriptions = pgTable("subscriptions", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  walletId: text("wallet_id")
    .notNull()
    .references(() => wallets.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  frequency: text("frequency").default("MONTHLY").notNull(),
  nextBillingDate: timestamp("next_billing_date", { mode: "date" }).notNull(),
  obligationType: obligationTypeEnum("obligation_type").default("DISCRETIONARY").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});


export const cryptoConnections = pgTable("crypto_connections", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(), // e.g. 'BINANCE', 'BYBIT', 'EVM', 'TON', 'SOLANA', 'SUI'
  providerName: text("provider_name").notNull(), // e.g. 'Binance Main', 'Metamask'
  address: text("address"),
  apiKey: text("api_key"),
  apiSecret: text("api_secret"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const cryptoAssets = pgTable("crypto_assets", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  connectionId: text("connection_id")
    .notNull()
    .references(() => cryptoConnections.id, { onDelete: "cascade" }),
  symbol: text("symbol").notNull(),
  balance: numeric("balance", { precision: 36, scale: 18 }).default("0").notNull(),
  fiatValue: numeric("fiat_value", { precision: 20, scale: 2 }).default("0").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const stockAssets = pgTable("stock_assets", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  brokerName: text("broker_name"),
  ticker: text("ticker").notNull(),
  shares: numeric("shares", { precision: 20, scale: 4 }).default("0").notNull(),
  averageBuyPrice: numeric("average_buy_price", { precision: 20, scale: 4 }).default("0").notNull(),
  currentPrice: numeric("current_price", { precision: 20, scale: 4 }).default("0").notNull(),
  currency: text("currency").default("IDR").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const stockTransactionTypeEnum = pgEnum("stock_transaction_type", ["BUY", "SELL", "SPLIT", "REVERSE_SPLIT"]);

export const stockTransactions = pgTable("stock_transactions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  assetId: text("asset_id")
    .notNull()
    .references(() => stockAssets.id, { onDelete: "cascade" }),
  type: stockTransactionTypeEnum("type").notNull(),
  shares: numeric("shares", { precision: 20, scale: 4 }).notNull(),
  pricePerShare: numeric("price_per_share", { precision: 20, scale: 4 }).notNull(),
  feeAmount: numeric("fee_amount", { precision: 20, scale: 2 }).default("0").notNull(),
  totalAmount: numeric("total_amount", { precision: 20, scale: 2 }).notNull(),
  realizedPnl: numeric("realized_pnl", { precision: 20, scale: 2 }), // Snapshot of net PnL realized at the moment of SELL
  date: timestamp("date", { mode: "date" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const mutualFundTypeEnum = pgEnum("mutual_fund_type", [
  "PASAR_UANG",
  "PENDAPATAN_TETAP",
  "CAMPURAN",
  "SAHAM",
  "INDEX",
]);

export const mutualFundAssets = pgTable("mutual_fund_assets", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  fundName: text("fund_name").notNull(),
  managerName: text("manager_name"),
  fundType: mutualFundTypeEnum("fund_type").notNull(),
  platform: text("platform").default("Bibit"),
  fundCode: text("fund_code"), // Added for Auto-Sync NAV
  totalUnits: numeric("total_units", { precision: 20, scale: 4 }).default("0").notNull(),
  totalInvested: numeric("total_invested", { precision: 20, scale: 2 }).default("0").notNull(),
  currentNav: numeric("current_nav", { precision: 20, scale: 4 }).default("0").notNull(),
  navDate: timestamp("nav_date", { mode: "date" }),
  currency: text("currency").default("IDR").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const mutualFundTransactionTypeEnum = pgEnum("mutual_fund_transaction_type", ["BUY", "SELL", "SPLIT", "REVERSE_SPLIT"]);

export const mutualFundTransactions = pgTable("mutual_fund_transactions", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  assetId: text("asset_id")
    .notNull()
    .references(() => mutualFundAssets.id, { onDelete: "cascade" }),
  type: mutualFundTransactionTypeEnum("type").notNull(),
  units: numeric("units", { precision: 20, scale: 4 }).notNull(),
  pricePerUnit: numeric("price_per_unit", { precision: 20, scale: 4 }).notNull(),
  feeAmount: numeric("fee_amount", { precision: 20, scale: 2 }).default("0").notNull(),
  totalAmount: numeric("total_amount", { precision: 20, scale: 2 }).notNull(),
  realizedPnl: numeric("realized_pnl", { precision: 20, scale: 2 }), // Snapshot of net PnL realized at the moment of SELL
  date: timestamp("date", { mode: "date" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const historicalNetWorth = pgTable("historical_net_worth", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  fiatTotal: numeric("fiat_total", { precision: 20, scale: 2 }).default("0").notNull(),
  cryptoTotal: numeric("crypto_total", { precision: 20, scale: 2 }).default("0").notNull(),
  stockTotal: numeric("stock_total", { precision: 20, scale: 2 }).default("0").notNull(),
  mutualFundTotal: numeric("mutual_fund_total", { precision: 20, scale: 2 }).default("0").notNull(),
  grandTotal: numeric("grand_total", { precision: 20, scale: 2 }).default("0").notNull(),
  date: timestamp("date", { mode: "date" }).defaultNow().notNull(),
});

export const passiveIncomeTypeEnum = pgEnum("passive_income_type", ["DIVIDEND", "STAKING", "INTEREST", "OTHER"]);
export const passiveIncomeStatusEnum = pgEnum("passive_income_status", ["PAID_TO_WALLET", "REINVESTED", "HELD_IN_BROKER"]);

export const passiveIncome = pgTable("passive_income", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  assetName: text("asset_name").notNull(),
  type: passiveIncomeTypeEnum("type").notNull(),
  amount: numeric("amount", { precision: 20, scale: 4 }).notNull(),
  currency: text("currency").default("IDR").notNull(),
  status: passiveIncomeStatusEnum("status").notNull(),
  date: timestamp("date", { mode: "date" }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const goalTypeEnum = pgEnum("goal_type", ["USER", "SYSTEM"]);

export const savingsGoals = pgTable("savings_goals", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  linkedWalletId: text("linked_wallet_id").references(() => wallets.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  targetAmount: numeric("target_amount", { precision: 20, scale: 2 }).notNull(),
  currentAmount: numeric("current_amount", { precision: 20, scale: 2 }).default("0").notNull(),
  priority: integer("priority").default(0).notNull(),
  targetDate: timestamp("target_date", { mode: "date" }),
  color: text("color").default("blue"),
  goalType: goalTypeEnum("goal_type").default("USER").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const walletRoleEnum = pgEnum("wallet_role", ["VIEWER", "EDITOR"]);

export const walletShares = pgTable("wallet_shares", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  walletId: text("wallet_id").notNull().references(() => wallets.id, { onDelete: "cascade" }),
  sharedWithUserId: text("shared_with_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: walletRoleEnum("role").default("VIEWER").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const walletInvites = pgTable("wallet_invites", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  walletId: text("wallet_id").notNull().references(() => wallets.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  role: walletRoleEnum("role").default("VIEWER").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const debtTypeEnum = pgEnum("debt_type", ["PAYABLE", "RECEIVABLE"]);

export const debts = pgTable("debts", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  type: debtTypeEnum("type").notNull(),
  totalAmount: numeric("total_amount", { precision: 20, scale: 2 }).notNull(),
  remainingAmount: numeric("remaining_amount", { precision: 20, scale: 2 }).notNull(),
  dueDate: timestamp("due_date", { mode: "date" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const assetTypeEnum = pgEnum("asset_type", ["CRYPTO", "STOCK", "MUTUAL_FUND"]);
export const alertConditionEnum = pgEnum("alert_condition", ["ABOVE", "BELOW"]);

export const priceAlerts = pgTable("price_alerts", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  assetType: assetTypeEnum("asset_type").notNull(),
  symbol: text("symbol").notNull(),
  targetPrice: numeric("target_price", { precision: 20, scale: 8 }).notNull(),
  condition: alertConditionEnum("condition").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  triggeredAt: timestamp("triggered_at"),
});
