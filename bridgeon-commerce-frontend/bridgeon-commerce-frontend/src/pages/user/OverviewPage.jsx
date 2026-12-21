import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/common/PageHeader";
import { ApiKeyReveal } from "@/components/dashboard/ApiKeyReveal";
import { useAuth } from "@/contexts/AuthContext";
import { CatalogueImage } from "@/components/common/CatalogueImage";
import { QueryState, useDashboardData } from "./DashboardPages";

export default function UserOverviewPage() {
  const { user, newApiKey, clearNewApiKey } = useAuth();
  const { state } = useLocation();
  const firstName = user?.name?.split(" ")[0];
  const usage = useDashboardData("usage");
  const products = useDashboardData("products");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const categories = [...new Set((products.data || []).map(p => p.category?.name).filter(Boolean))].sort();
  const visibleProducts = (products.data || []).filter(p => (!category || p.category?.name === category) && `${p.name} ${p.sku}`.toLowerCase().includes(search.toLowerCase()));
  const total = (usage.data || []).reduce((sum, day) => sum + day.totalRequests, 0);
  const failed = (usage.data || []).reduce((sum, day) => sum + day.failedRequests, 0);

  return (
    <>
      <PageHeader
        title={state?.justRegistered ? `Welcome to Bridgeon, ${firstName}` : `Welcome back, ${firstName}`}
        description={state?.justRegistered ? "Your account is ready." : "Your catalogue and recorded usage at a glance."}
        actions={
          <Button asChild variant="outline">
            <Link to="/dashboard/documentation">
              <BookOpen className="h-4 w-4" aria-hidden /> API documentation
            </Link>
          </Button>
        }
      />

      {newApiKey && (
        <div className="mb-6">
          <ApiKeyReveal apiKey={newApiKey} onDismiss={clearNewApiKey} />
        </div>
      )}

      <h2 className="mb-3 text-lg font-semibold">Usage over 30 days</h2>
      {usage.isPending || usage.isError ? <QueryState query={usage} /> : <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5"><p className="text-sm text-muted-foreground">Recorded requests</p><p className="text-3xl font-semibold">{total.toLocaleString()}</p></Card>
        <Card className="p-5"><p className="text-sm text-muted-foreground">Failed requests</p><p className="text-3xl font-semibold">{failed.toLocaleString()}</p></Card>
      </div>}
      <h2 className="mb-3 mt-8 text-lg font-semibold">Active catalogue</h2>
      <div className="mb-4 flex flex-wrap gap-3"><Input className="max-w-sm" aria-label="Search products" placeholder="Search name or SKU" value={search} onChange={e => setSearch(e.target.value)} />
        <select aria-label="Filter by category" className="h-10 rounded-lg border border-input bg-card px-3 text-sm" value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>{categories.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
      {products.isPending || products.isError ? <QueryState query={products} /> : visibleProducts.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visibleProducts.map(product => <Card key={product._id} className="overflow-hidden">
          <CatalogueImage url={product.imageUrl} alt={product.name} className="h-36 w-full" />
          <div className="space-y-1 p-4"><p className="text-xs text-muted-foreground">{product.category?.name || "Uncategorized"}</p><h3 className="font-semibold">{product.name}</h3><p className="text-sm">{product.price.toFixed(2)} · {product.stock} in stock</p></div>
        </Card>)}
      </div> : <Card className="p-5 text-sm text-muted-foreground">No active products yet.</Card>}
    </>
  );
}
