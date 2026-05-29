import { db } from "../src/db";
import { users } from "../src/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

async function main() {
  const email = "test@example.com";
  const rawPassword = "password123";
  const name = "Test User";

  console.log(`Checking if user ${email} exists...`);
  
  const existingUser = await db.select().from(users).where(eq(users.email, email)).limit(1);
  
  const hashedPassword = await bcrypt.hash(rawPassword, 10);

  if (existingUser.length > 0) {
    console.log(`User exists. Updating password...`);
    await db.update(users).set({ password: hashedPassword }).where(eq(users.email, email));
    console.log(`Password updated successfully!`);
  } else {
    console.log(`Creating new user...`);
    await db.insert(users).values({
      name,
      email,
      password: hashedPassword,
    });
    console.log(`User created successfully!`);
  }
  
  console.log(`\nYou can now log in with:`);
  console.log(`Email: ${email}`);
  console.log(`Password: ${rawPassword}`);
  
  process.exit(0);
}

main().catch((err) => {
  console.error("Error creating user:", err);
  process.exit(1);
});
