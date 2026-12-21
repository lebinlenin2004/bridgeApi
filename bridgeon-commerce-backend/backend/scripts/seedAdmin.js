import { z } from "zod";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { Admin } from "../src/models/Admin.js";
import { hashPassword } from "../src/services/auth.service.js";
import { password } from "../src/validators/auth.validator.js";

// Creates the first super-admin from environment variables. Never exposed over HTTP.
const input = z
  .object({
    name: z.string().trim().min(2).default("Super Admin"),
    email: z.string().trim().toLowerCase().email(),
    password,
  })
  .safeParse({ name: process.env.ADMIN_SEED_NAME || undefined, email: process.env.ADMIN_SEED_EMAIL, password: process.env.ADMIN_SEED_PASSWORD });

if (!input.success) {
  console.error("Set ADMIN_SEED_EMAIL and a strong ADMIN_SEED_PASSWORD (8+ chars, upper, lower, number):");
  input.error.issues.forEach((i) => console.error(`  - ${i.path.join(".")}: ${i.message}`));
  process.exit(1);
}

await connectDatabase();
try {
  if (await Admin.exists({ email: input.data.email })) {
    console.log("An admin with that email already exists. Nothing changed.");
  } else {
    await Admin.create({ ...input.data, password: await hashPassword(input.data.password), adminLevel: "super_admin" });
    console.log(`Super-admin created: ${input.data.email}`);
  }
} finally {
  await disconnectDatabase();
}
