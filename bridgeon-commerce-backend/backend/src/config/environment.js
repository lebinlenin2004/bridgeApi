import dotenv from "dotenv";
import { z } from "zod";
import { MONGO_SCHEME, redactMongoUri, stripWrappingQuotes } from "../utils/mongoUri.js";

// Loads .env from the directory the process was started in. Existing OS/terminal variables win over .env.
const dotenvResult = dotenv.config();

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z
    .string({ required_error: "is missing", invalid_type_error: "must be text" })
    .trim()
    .transform(stripWrappingQuotes)
    .refine((v) => v.length > 0, "is empty")
    .refine((v) => MONGO_SCHEME.test(v), "must start with mongodb:// or mongodb+srv://"),
  JWT_SECRET: z.string().min(32, "must be at least 32 characters"),
  ADMIN_JWT_SECRET: z.string().min(32, "must be at least 32 characters"),
  API_KEY_PEPPER: z.string().min(32, "must be at least 32 characters"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  ADMIN_JWT_EXPIRES_IN: z.string().default("8h"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).max(15).default(12),
  CLIENT_URLS: z.string().default("http://localhost:5173"),
  DEFAULT_DAILY_LIMIT: z.coerce.number().int().positive().default(1000),
  DEFAULT_PER_MINUTE_LIMIT: z.coerce.number().int().positive().default(60),
  API_KEY_TTL_DAYS: z.coerce.number().int().positive().default(365),
  LOG_RETENTION_DAYS: z.coerce.number().int().positive().default(30),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const problems = parsed.error.issues.map((i) => `  - ${i.path.join(".")}: ${i.message}`).join("\n");
  const hints = [];

  if (parsed.error.issues.some((i) => i.path[0] === "MONGODB_URI")) {
    const raw = process.env.MONGODB_URI;
    const fileValue = dotenvResult.parsed?.MONGODB_URI;
    if (raw) hints.push(`MONGODB_URI currently starts with: ${redactMongoUri(raw)}`);
    hints.push(
      "MONGODB_URI must contain only the connection string, e.g.",
      "  MONGODB_URI=mongodb://127.0.0.1:27017/bridgeon_commerce",
      "  MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/bridgeon_commerce",
      "Common mistakes: a leading command (Atlas shows 'mongosh \"...\"'), 'MONGODB_URI=' written twice, an unfilled <placeholder>, or no mongodb:// prefix."
    );
    if (fileValue !== undefined && raw !== fileValue) {
      hints.push("A MONGODB_URI variable set in your terminal/system is overriding the one in .env. Remove it (PowerShell: Remove-Item Env:MONGODB_URI, macOS/Linux: unset MONGODB_URI) and restart.");
    }
    if (dotenvResult.error) {
      hints.push(`No .env file was found in ${process.cwd()}. Create it from .env.example and start the server from the backend folder.`);
    }
  }

  console.error(`Invalid environment configuration:\n${problems}\n${hints.length ? `\n${hints.join("\n")}\n` : ""}\nSee .env.example.`);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  isProduction: parsed.data.NODE_ENV === "production",
  isTest: parsed.data.NODE_ENV === "test",
  clientUrls: parsed.data.CLIENT_URLS.split(",").map((s) => s.trim()).filter(Boolean),
};
