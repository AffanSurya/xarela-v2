import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { db } from "@/db";
import { users, accounts, sessions, verificationTokens } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { seedDefaultCategories } from "@/lib/default-data";
import { encryptDeterministic, decryptDeterministic } from "@/lib/encryption";

const baseAdapter = DrizzleAdapter(db, {
  usersTable: users,
  accountsTable: accounts,
  sessionsTable: sessions,
  verificationTokensTable: verificationTokens,
});

const customAdapter = {
  ...baseAdapter,
  async createUser(user: unknown) {
    const createdUser = await baseAdapter.createUser!({
      ...user,
      email: encryptDeterministic(user.email),
    });
    return { ...createdUser, email: decryptDeterministic(createdUser.email) };
  },
  async getUserByEmail(email: string) {
    const encryptedEmail = encryptDeterministic(email);
    const userRecord = await db
      .select()
      .from(users)
      .where(or(
        eq(users.email, encryptedEmail),
        eq(users.email, email)
      ))
      .limit(1);
    const user = userRecord[0];
    return user ? { ...user, email: decryptDeterministic(user.email) } : null;
  },
  async getUser(id: string) {
    const user = await baseAdapter.getUser!(id);
    return user ? { ...user, email: decryptDeterministic(user.email) } : null;
  },
  async getUserByAccount(provider_providerAccountId: unknown) {
    const user = await baseAdapter.getUserByAccount!(provider_providerAccountId);
    return user ? { ...user, email: decryptDeterministic(user.email) } : null;
  },
  async updateUser(user: unknown) {
    const dataToUpdate = { ...user };
    if (dataToUpdate.email) {
      dataToUpdate.email = encryptDeterministic(dataToUpdate.email);
    }
    const updated = await baseAdapter.updateUser!(dataToUpdate);
    return updated ? { ...updated, email: decryptDeterministic(updated.email) } : updated;
  },
  async getSessionAndUser(sessionToken: string) {
    const result = await baseAdapter.getSessionAndUser!(sessionToken);
    if (result) {
      return {
        session: result.session,
        user: { ...result.user, email: decryptDeterministic(result.user.email) },
      };
    }
    return result;
  }
};

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: customAdapter as unknown,
  session: { strategy: "jwt" },
  trustHost: true,
  debug: true,
  pages: {
    signIn: "/sign-in",
  },
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.currency = user.currency || "IDR";
        token.language = user.language || "en";
        token.hasCompletedOnboarding = user.hasCompletedOnboarding || false;
      }
      if (trigger === "update" && session) {
        if (session.name) token.name = session.name;
        if (session.currency) token.currency = session.currency;
        if (session.language) token.language = session.language;
        if (session.hasCompletedOnboarding !== undefined) token.hasCompletedOnboarding = session.hasCompletedOnboarding;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token?.id) {
        session.user.id = token.id as string;
        session.user.currency = (token.currency as string) || "IDR";
        session.user.language = (token.language as string) || "en";
        session.user.hasCompletedOnboarding = (token.hasCompletedOnboarding as boolean) || false;
      }
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (user?.id) {
        await seedDefaultCategories(user.id);
      }
    },
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    }),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const encryptedEmail = encryptDeterministic(credentials.email as string);

        const userRecord = await db
          .select()
          .from(users)
          .where(or(
            eq(users.email, encryptedEmail),
            eq(users.email, credentials.email as string)
          ))
          .limit(1);

        const user = userRecord[0];

        if (!user || !user.password) {
          return null;
        }

        const isValid = await bcrypt.compare(
          credentials.password as string,
          user.password
        );

        if (isValid) {
          return { ...user, email: decryptDeterministic(user.email) };
        }

        return null;
      },
    }),
  ],
});
