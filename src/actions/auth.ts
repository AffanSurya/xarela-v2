"use server";

import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { encryptDeterministic } from "@/lib/encryption";
import { z } from "zod";
import { RegisterSchema, SignInSchema } from "@/lib/schemas";
import { seedDefaultCategories } from "@/lib/default-data";
import { signIn } from "@/auth";
import { AuthError } from "next-auth";

export type ActionResponse<T = void> =
  | { success: true; data?: T }
  | { success: false; error: { code: string; message: string; fields?: Record<string, string> } };

export async function registerAction(
  rawData: z.infer<typeof RegisterSchema>
): Promise<ActionResponse> {
  try {
    const parsed = RegisterSchema.safeParse(rawData);
    if (!parsed.success) {
      const fields: Record<string, string> = {};
      for (const [key, value] of Object.entries(parsed.error.flatten().fieldErrors)) {
        if (value && value.length > 0) {
          fields[key] = value[0];
        }
      }
      return {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid input fields.", fields },
      };
    }

    const { name, email, password } = parsed.data;
    const encryptedEmail = encryptDeterministic(email);

    // Check if user exists
    const [existingUser] = await db
      .select()
      .from(users)
      .where(or(
        eq(users.email, encryptedEmail),
        eq(users.email, email)
      ))
      .limit(1);

    if (existingUser) {
      return {
        success: false,
        error: {
          code: "USER_EXISTS",
          message: "Email is already registered.",
          fields: { email: "Email is already taken" },
        },
      };
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const [newUser] = await db
      .insert(users)
      .values({
        name,
        email: encryptedEmail,
        password: hashedPassword,
      })
      .returning();

    if (newUser?.id) {
      // Automatically seed default categories for the newly registered user
      await seedDefaultCategories(newUser.id);
    }

    return { success: true };
  } catch (_err) {
    return {
      success: false,
      error: { code: "INTERNAL_ERROR", message: "An unexpected error occurred." },
    };
  }
}

export async function credentialsSignInAction(
  rawData: z.infer<typeof SignInSchema>
): Promise<ActionResponse> {
  try {
    const parsed = SignInSchema.safeParse(rawData);
    if (!parsed.success) {
      return {
        success: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid credentials format." },
      };
    }

    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });

    return { success: true };
  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return { success: false, error: { code: "AUTH_ERROR", message: "Invalid email or password." } };
        default:
          return { success: false, error: { code: "AUTH_ERROR", message: "Something went wrong." } };
      }
    }
    throw error; // Let Next.js handle redirects if any
  }
}
