import NextAuth, { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      currency: string;
      language: string;
      hasCompletedOnboarding: boolean;
      riskProfile: "CONSERVATIVE" | "MODERATE" | "AGGRESSIVE";
      budgetResetDay: number;
    } & DefaultSession["user"];
  }

  interface User {
    currency?: string;
    language?: string;
    hasCompletedOnboarding?: boolean;
    riskProfile?: "CONSERVATIVE" | "MODERATE" | "AGGRESSIVE";
    budgetResetDay?: number;
  }
}
