import { Outlet } from "react-router-dom";
import { Logo } from "@/components/common/Logo";

const snippet = `curl "https://api.bridgeon.dev/v1/products?limit=3" \\
  -H "x-api-key: brg_live_••••••••"

{
  "data": [
    { "name": "Aero Runner Shoes", "price": 89.0 },
    { "name": "Linen Overshirt", "price": 64.5 },
    { "name": "Studio Headphones", "price": 129.0 }
  ],
  "page": 1
}`;

export default function AuthLayout() {
  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
      <div className="flex flex-col px-5 py-8 sm:px-10">
        <Logo />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <Outlet />
        </div>
      </div>
      <aside className="hidden border-l bg-card lg:flex lg:flex-col lg:justify-center lg:px-12" aria-hidden>
        <h2 className="max-w-sm text-2xl font-semibold leading-snug tracking-tight">Real product data for the store you're building.</h2>
        <p className="mt-3 max-w-sm text-sm text-muted-foreground">
          Register, get a free API key, and pull products and categories into your own e-commerce app.
        </p>
        <pre className="mt-8 overflow-hidden rounded-xl border bg-secondary/60 p-5 font-mono text-xs leading-relaxed text-secondary-foreground">{snippet}</pre>
      </aside>
    </div>
  );
}
