import { relations } from "drizzle-orm/relations";
import { users, sessions, categories, wallets, transactions, subscriptions, accounts } from "./schema";

export const sessionsRelations = relations(sessions, ({one}) => ({
	user: one(users, {
		fields: [sessions.userId],
		references: [users.id]
	}),
}));

export const usersRelations = relations(users, ({many}) => ({
	sessions: many(sessions),
	categories: many(categories),
	wallets: many(wallets),
	subscriptions: many(subscriptions),
	accounts: many(accounts),
}));

export const categoriesRelations = relations(categories, ({one, many}) => ({
	user: one(users, {
		fields: [categories.userId],
		references: [users.id]
	}),
	transactions: many(transactions),
}));

export const walletsRelations = relations(wallets, ({one, many}) => ({
	user: one(users, {
		fields: [wallets.userId],
		references: [users.id]
	}),
	transactions: many(transactions),
	subscriptions: many(subscriptions),
}));

export const transactionsRelations = relations(transactions, ({one}) => ({
	wallet: one(wallets, {
		fields: [transactions.walletId],
		references: [wallets.id]
	}),
	category: one(categories, {
		fields: [transactions.categoryId],
		references: [categories.id]
	}),
}));

export const subscriptionsRelations = relations(subscriptions, ({one}) => ({
	user: one(users, {
		fields: [subscriptions.userId],
		references: [users.id]
	}),
	wallet: one(wallets, {
		fields: [subscriptions.walletId],
		references: [wallets.id]
	}),
}));

export const accountsRelations = relations(accounts, ({one}) => ({
	user: one(users, {
		fields: [accounts.userId],
		references: [users.id]
	}),
}));