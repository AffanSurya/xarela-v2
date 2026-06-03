import { db } from "@/db";
import { categories } from "@/db/schema";

export const DEFAULT_CATEGORIES = [
  // Income Categories
  { name: "Gaji", type: "INCOME" as const, icon: "Briefcase" },
  { name: "Bonus", type: "INCOME" as const, icon: "Gift" },
  { name: "Investasi", type: "INCOME" as const, icon: "TrendingUp" },
  { name: "Lain-lain", type: "INCOME" as const, icon: "PlusCircle" },

  // Expense Categories
  { name: "Makanan", type: "EXPENSE" as const, icon: "Utensils" },
  { name: "Transportasi", type: "EXPENSE" as const, icon: "Car" },
  { name: "Belanja", type: "EXPENSE" as const, icon: "ShoppingCart" },
  { name: "Tagihan", type: "EXPENSE" as const, icon: "FileText" },
  { name: "Hiburan", type: "EXPENSE" as const, icon: "Tv" },
  { name: "Kesehatan", type: "EXPENSE" as const, icon: "HeartPulse" },
  { name: "Lain-lain", type: "EXPENSE" as const, icon: "MinusCircle" },
];

export async function seedDefaultCategories(userId: string) {
  try {
    const values = DEFAULT_CATEGORIES.map((cat) => ({
      userId,
      name: cat.name,
      type: cat.type,
      icon: cat.icon,
    }));

    await db.insert(categories).values(values);
    console.log(`Successfully seeded default categories for user ${userId}`);
  } catch (error) {
    console.error(`Failed to seed default categories for user ${userId}:`, error);
  }
}
