import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/common/FormField";
import { FormAlert } from "@/components/common/FormAlert";
import { PasswordInput } from "@/components/common/PasswordInput";
import { useAuth } from "@/contexts/AuthContext";
import { authService } from "@/services/auth.service";
import { getErrorMessage } from "@/services/api";
import { registerSchema } from "@/validations/auth.schema";

export default function RegisterPage() {
  const { startSession } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "", projectName: "", techStack: "", terms: false },
  });

  const mutation = useMutation({
    mutationFn: ({ terms, ...payload }) => authService.register(payload),
    onSuccess: (data) => {
      startSession({ token: data.token, user: data.user, apiKey: data.apiKey });
      navigate("/dashboard", { replace: true, state: { justRegistered: true } });
    },
    onError: (error) => {
      // Map server-side field errors (e.g. email already taken) onto the form.
      const fieldErrors = error.normalized?.fieldErrors;
      if (fieldErrors && typeof fieldErrors === "object") {
        Object.entries(fieldErrors).forEach(([field, message]) => setError(field, { message: String(message) }));
      }
    },
  });

  const invalid = (name) => ({ "aria-invalid": !!errors[name], "aria-describedby": errors[name] ? `${name}-error` : undefined });

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
      <p className="mt-1 text-sm text-muted-foreground">Free API key, ready as soon as you sign up.</p>

      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate className="mt-8 space-y-5">
        <FormAlert message={mutation.isError ? getErrorMessage(mutation.error) : null} />

        <FormField id="name" label="Full name" error={errors.name?.message}>
          <Input id="name" autoComplete="name" autoFocus {...invalid("name")} {...register("name")} />
        </FormField>

        <FormField id="email" label="Email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" {...invalid("email")} {...register("email")} />
        </FormField>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="password" label="Password" error={errors.password?.message} hint="8+ characters, with upper, lower and a number">
            <PasswordInput id="password" autoComplete="new-password" {...invalid("password")} {...register("password")} />
          </FormField>
          <FormField id="confirmPassword" label="Confirm password" error={errors.confirmPassword?.message}>
            <PasswordInput id="confirmPassword" autoComplete="new-password" {...invalid("confirmPassword")} {...register("confirmPassword")} />
          </FormField>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="projectName" label="Project name" optional error={errors.projectName?.message}>
            <Input id="projectName" {...invalid("projectName")} {...register("projectName")} />
          </FormField>
          <FormField id="techStack" label="Technology stack" optional error={errors.techStack?.message}>
            <Input id="techStack" placeholder="React, Node.js" {...invalid("techStack")} {...register("techStack")} />
          </FormField>
        </div>

        <div className="space-y-1.5">
          <Controller
            control={control}
            name="terms"
            render={({ field }) => (
              <label className="flex cursor-pointer items-start gap-2 text-sm">
                <Checkbox className="mt-0.5" checked={field.value} onCheckedChange={field.onChange} aria-invalid={!!errors.terms} />
                <span>I agree to the terms and conditions</span>
              </label>
            )}
          />
          {errors.terms && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {errors.terms.message}
            </p>
          )}
        </div>

        <Button type="submit" className="w-full" loading={mutation.isPending}>
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link to="/login" className="font-medium text-primary hover:underline">
          Log in
        </Link>
      </p>
    </>
  );
}
