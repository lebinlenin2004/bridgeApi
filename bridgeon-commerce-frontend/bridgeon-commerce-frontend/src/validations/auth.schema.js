import { z } from "zod";

const email = z.string().trim().min(1, "Enter your email").email("Enter a valid email address");

const password = z
  .string()
  .min(8, "Use at least 8 characters")
  .regex(/[a-z]/, "Include a lowercase letter")
  .regex(/[A-Z]/, "Include an uppercase letter")
  .regex(/[0-9]/, "Include a number");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
  remember: z.boolean().default(false),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name"),
    email,
    password,
    confirmPassword: z.string().min(1, "Confirm your password"),
    projectName: z.string().trim().max(80, "Keep it under 80 characters").optional(),
    techStack: z.string().trim().max(120, "Keep it under 120 characters").optional(),
    terms: z.boolean().refine((v) => v === true, { message: "Accept the terms to continue" }),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords don't match" });

export const forgotPasswordSchema = z.object({ email });
