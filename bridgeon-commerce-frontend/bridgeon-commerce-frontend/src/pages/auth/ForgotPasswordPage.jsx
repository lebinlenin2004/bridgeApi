import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/common/FormField";
import { FormAlert } from "@/components/common/FormAlert";
import { authService } from "@/services/auth.service";
import { getErrorMessage } from "@/services/api";
import { forgotPasswordSchema } from "@/validations/auth.schema";

export default function ForgotPasswordPage() {
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });

  const mutation = useMutation({ mutationFn: authService.forgotPassword });

  if (mutation.isSuccess) {
    return (
      <div role="status">
        <MailCheck className="h-8 w-8 text-success" aria-hidden />
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">Check your email</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          If an account exists for {getValues("email")}, we've sent a link to reset your password.
        </p>
        <Button asChild variant="outline" className="mt-6">
          <Link to="/login">Back to log in</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Reset your password</h1>
      <p className="mt-1 text-sm text-muted-foreground">Enter your email and we'll send you a reset link.</p>

      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate className="mt-8 space-y-5">
        <FormAlert message={mutation.isError ? getErrorMessage(mutation.error) : null} />
        <FormField id="email" label="Email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" autoFocus aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} {...register("email")} />
        </FormField>
        <Button type="submit" className="w-full" loading={mutation.isPending}>
          Send reset link
        </Button>
      </form>

      <p className="mt-6 text-center text-sm">
        <Link to="/login" className="font-medium text-primary hover:underline">
          Back to log in
        </Link>
      </p>
    </>
  );
}
