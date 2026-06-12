import NextAuth, { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      currency: string;
      language: string;
      hasCompletedOnboarding: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    currency?: string;
    language?: string;
    hasCompletedOnboarding?: boolean;
  }
}
