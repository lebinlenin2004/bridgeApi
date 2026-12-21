import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { FormField } from "@/components/common/FormField";
import { FormAlert } from "@/components/common/FormAlert";
import { PasswordInput } from "@/components/common/PasswordInput";
import { useAuth } from "@/contexts/AuthContext";
import { authService } from "@/services/auth.service";
import { getErrorMessage } from "@/services/api";
import { loginSchema } from "@/validations/auth.schema";
import { homeForRole } from "@/utils/roles";

export default function LoginPage() {
  const { startSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "", remember: false } });

  const mutation = useMutation({
    mutationFn: authService.login,
    onSuccess: (data, values) => {
      startSession({ token: data.token, user: data.user, remember: values.remember });
      toast.success(`Welcome back, ${data.user.name.split(" ")[0]}`);
      const from = location.state?.from?.pathname;
      navigate(from && from !== "/login" ? from : homeForRole(data.user.role), { replace: true });
    },
  });

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Log in</h1>
      <p className="mt-1 text-sm text-muted-foreground">Access your API key, usage and documentation.</p>

      <form onSubmit={handleSubmit((v) => mutation.mutate(v))} noValidate className="mt-8 space-y-5">
        <FormAlert message={mutation.isError ? getErrorMessage(mutation.error) : null} />

        <FormField id="email" label="Email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" autoFocus aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} {...register("email")} />
        </FormField>

        <FormField id="password" label="Password" error={errors.password?.message}>
          <PasswordInput id="password" autoComplete="current-password" aria-invalid={!!errors.password} aria-describedby={errors.password ? "password-error" : undefined} {...register("password")} />
        </FormField>

        <div className="flex items-center justify-between">
          <Controller
            control={control}
            name="remember"
            render={({ field }) => (
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                Remember me
              </label>
            )}
          />
          <Link to="/forgot-password" className="text-sm font-medium text-primary hover:underline">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" className="w-full" loading={mutation.isPending}>
          Log in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New here?{" "}
        <Link to="/register" className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
