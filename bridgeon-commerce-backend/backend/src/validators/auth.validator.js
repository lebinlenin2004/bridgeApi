import { z } from "zod";

const email = z.string({ required_error: "Email is required" }).trim().toLowerCase().email("Enter a valid email address").max(254);

// 72 = bcrypt's input limit.
export const password = z
  .string({ required_error: "Password is required" })
  .min(8, "Use at least 8 characters")
  .max(72, "Use at most 72 characters")
  .regex(/[a-z]/, "Include a lowercase letter")
  .regex(/[A-Z]/, "Include an uppercase letter")
  .regex(/[0-9]/, "Include a number");

const optionalText = (max) =>
  z.string().trim().max(max, `Keep it under ${max} characters`).optional().transform((v) => v || undefined);

export const registerSchema = z
  .object({
    name: z.string({ required_error: "Name is required" }).trim().min(2, "Enter your full name").max(80),
    email,
    password,
    confirmPassword: z.string({ required_error: "Confirm your password" }),
    projectName: optionalText(80),
    techStack: optionalText(120),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords don't match" });

export const loginSchema = z.object({
  email,
  password: z.string({ required_error: "Password is required" }).min(1, "Password is required").max(72),
});

export const forgotPasswordSchema = z.object({ email });

export const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name").max(80).optional(),
    projectName: z.string().trim().max(80).optional(),
    techStack: z.string().trim().max(120).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, { message: "Provide at least one field to update" });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password"),
    newPassword: password,
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords don't match" })
  .refine((d) => d.newPassword !== d.currentPassword, { path: ["newPassword"], message: "Choose a different password" });
