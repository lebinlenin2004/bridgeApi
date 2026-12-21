import { Link } from "react-router-dom";
import { cn } from "@/utils/cn";

export function Logo({ to = "/", className }) {
  return (
    <Link to={to} className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}>
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary font-mono text-sm text-primary-foreground" aria-hidden>
        B
      </span>
      <span>Bridgeon Commerce API</span>
    </Link>
  );
}
