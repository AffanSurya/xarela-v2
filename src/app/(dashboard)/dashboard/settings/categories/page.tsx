import React from "react";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { categories, categoryBudgets } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { BentoCard } from "@/components/shared/BentoCard";
import { Tags, ArrowDownRight, ArrowUpRight } from "lucide-react";
import * as LucideIcons from "lucide-react";
import { CreateCategoryModal } from "@/components/dashboard/CreateCategoryModal";
import { CategoryRowActions } from "@/components/dashboard/CategoryRowActions";
import { getDictionary } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/api/auth/signin?callbackUrl=/dashboard/settings/categories");
  }

  const locale = (session.user.language as "en" | "id") || "en";
  const dict = await getDictionary(locale);

  const [userCategories, userBudgets] = await Promise.all([
    db.select()
      .from(categories)
      .where(eq(categories.userId, session.user.id))
      .orderBy(desc(categories.type), categories.name),
    db.select()
      .from(categoryBudgets)
      .where(eq(categoryBudgets.userId, session.user.id))
  ]);

  const budgetMap = userBudgets.reduce((acc, b) => {
    acc[b.categoryId] = b.budgetLimit;
    return acc;
  }, {} as Record<string, string>);

  return (
    <div className="space-y-8 p-6 md:p-8 animate-in fade-in duration-500">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-zinc-100">
            {dict.settings?.category_management || "Category Management"}
          </h1>
          <p className="text-zinc-500 text-sm mt-1">
            {dict.settings?.category_desc || "Organize your income and expense categories for better cash flow tracking."}
          </p>
        </div>
        <CreateCategoryModal />
      </div>

      <div className="grid grid-cols-1 gap-6">
        <BentoCard className="flex flex-col p-0 overflow-hidden border-white/5">
          <div className="p-6 border-b border-white/5 bg-zinc-950/50 flex items-center gap-3">
            <Tags className="h-5 w-5 text-zinc-400" />
            <h2 className="text-lg font-bold text-zinc-100">{dict.settings?.your_categories || "Your Categories"}</h2>
          </div>

          <div className="divide-y divide-white/5">
            {userCategories.map((category) => {
              const isIncome = category.type === "INCOME";
              const IconComponent = category.icon && (LucideIcons as unknown as Record<string, React.ElementType>)[category.icon]
                ? (LucideIcons as unknown as Record<string, React.ElementType>)[category.icon]
                : (isIncome ? ArrowDownRight : ArrowUpRight);

              return (
                <div key={category.id} className="p-4 md:p-6 flex items-center justify-between hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`h-12 w-12 rounded-xl flex items-center justify-center text-xl shadow-inner border ${
                      isIncome 
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
                        : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                    }`}>
                      <IconComponent className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-zinc-100 text-base flex items-center gap-2">
                        {category.name}
                        {budgetMap[category.id] && (
                          <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-md font-medium tracking-wide">
                            {dict.settings?.limit || "Limit: "} {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(Number(budgetMap[category.id]))}
                          </span>
                        )}
                      </h3>
                      <div className="flex items-center gap-2 text-xs font-semibold mt-1 uppercase tracking-wider">
                        <span className={isIncome ? "text-emerald-500" : "text-rose-500"}>
                          {category.type}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <CategoryRowActions 
                      categoryId={category.id}
                      categoryName={category.name}
                      categoryIcon={category.icon}
                      categoryType={category.type}
                    />
                  </div>
                </div>
              );
            })}

            {userCategories.length === 0 && (
              <div className="p-12 text-center flex flex-col items-center justify-center">
                <div className="p-4 rounded-full bg-zinc-900 border border-white/5 mb-4">
                  <Tags className="h-8 w-8 text-zinc-600" />
                </div>
                <h3 className="text-lg font-bold text-zinc-300">{dict.settings?.no_categories || "No Custom Categories"}</h3>
                <p className="text-sm text-zinc-500 mt-1 max-w-sm mx-auto">
                  {dict.settings?.no_categories_desc || "Create your first category to start organizing your financial ledgers systematically."}
                </p>
                <div className="mt-6">
                  <CreateCategoryModal />
                </div>
              </div>
            )}
          </div>
        </BentoCard>
      </div>
    </div>
  );
}
