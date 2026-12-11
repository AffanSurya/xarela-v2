import { z } from "zod";

export const CreateWalletSchema = z.object({
  name: z.string().min(1, "Name is required").max(50, "Name must be under 50 characters"),
  currency: z.string().length(3, "Currency must be 3 characters").default("IDR"),
  balance: z.coerce.number().min(0, "Balance cannot be negative").default(0),
  isDefault: z.boolean().default(false),
  isLiquid: z.boolean().default(true),
});

export const UpdateWalletSchema = z.object({
  id: z.string().min(1, "Wallet ID is required"),
  name: z.string().min(1, "Name is required").max(50, "Name must be under 50 characters"),
  isDefault: z.boolean(),
  isLiquid: z.boolean().default(true),
});

export const AdjustBalanceSchema = z.object({
  walletId: z.string().min(1, "Wallet ID is required"),
  actualBalance: z.coerce.number().min(0, "Actual balance cannot be negative"),
});

export const CreateCategorySchema = z.object({
  name: z.string().min(1, "Name is required").max(50, "Name must be under 50 characters"),
  type: z.enum(["INCOME", "EXPENSE"]),
  icon: z.string().optional().nullable(),
});

export const UpdateCategorySchema = z.object({
  id: z.string().min(1, "Category ID is required"),
  name: z.string().min(1, "Name is required").max(50, "Name must be under 50 characters"),
  type: z.enum(["INCOME", "EXPENSE"]),
  icon: z.string().optional().nullable(),
});

export const CreateTransactionSchema = z.object({
  walletId: z.string().min(1, "Wallet is required"),
  toWalletId: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
  amount: z.coerce.number().positive("Amount must be a positive number"),
  type: z.enum(["INCOME", "EXPENSE", "TRANSFER"]),
  description: z.string().optional().nullable(),
  date: z.coerce.date(),
  feeAmount: z.coerce.number().min(0).optional().nullable(),
  feeCategoryId: z.string().optional().nullable(),
  isPlannedPurchase: z.boolean().optional().default(false),
  savingsGoalId: z.string().optional().nullable(),
}).refine(data => {
  if (data.type === "TRANSFER" && !data.toWalletId) {
    return false;
  }
  if (data.type === "TRANSFER" && data.walletId === data.toWalletId) {
    return false;
  }
  return true;
}, {
  message: "Destination wallet is required and must be different for transfers",
  path: ["toWalletId"],
});

export const CreateSubscriptionSchema = z.object({
  walletId: z.string().min(1, "Wallet is required"),
  name: z.string().min(1, "Subscription name is required").max(100, "Name must be under 100 characters"),
  amount: z.coerce.number().positive("Billing amount must be a positive number"),
  frequency: z.enum(["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]).default("MONTHLY"),
  nextBillingDate: z.coerce.date(),
  obligationType: z.enum(["DISCRETIONARY", "MANDATORY", "TAX"]).default("DISCRETIONARY"),
});

// Authentication Schemas
export const RegisterSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(50, "Name must be under 50 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const SignInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const SetCategoryBudgetSchema = z.object({
  categoryId: z.string().min(1, "Category ID is required"),
  budgetLimit: z.coerce.number().min(0, "Budget limit cannot be negative"),
});
