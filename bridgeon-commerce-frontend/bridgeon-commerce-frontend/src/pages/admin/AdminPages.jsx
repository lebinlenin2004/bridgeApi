import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, FolderTree, Package, Plus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/common/PageHeader";
import { adminCommerce as service } from "@/services/admin-commerce.service";
import { getErrorMessage } from "@/services/api";
import { useAuth } from "@/contexts/AuthContext";
import { CatalogueImage } from "@/components/common/CatalogueImage";
import { DailyChart } from "@/components/common/DailyChart";

const useData = (resource) => useQuery({ queryKey: ["admin-commerce", resource], queryFn: () => service.get(resource) });
const fieldClass = "space-y-1.5 text-sm font-medium";
const selectClass = "h-10 w-full rounded-lg border border-input bg-card px-3 text-sm";
function ImageField({ value, onChange, onUploading }) {
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  async function upload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError("");
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError("Choose a PNG, JPEG or WebP image up to 5 MB.");
      event.target.value = "";
      return;
    }
    setUploading(true);
    onUploading(true);
    try { onChange(await service.uploadImage(file)); }
    catch (e) { setError(getErrorMessage(e)); }
    finally { setUploading(false); onUploading(false); event.target.value = ""; }
  }
  return <div className="space-y-2"><label className={fieldClass}>Image URL<Input required value={value || ""} onChange={e => onChange(e.target.value)} placeholder="https://example.com/image.jpg" /></label>
    <label className="block space-y-1 text-sm font-medium">Or upload an image<input type="file" accept="image/png,image/jpeg,image/webp" disabled={uploading} onChange={upload} className="block w-full text-sm file:mr-3 file:rounded-lg file:border file:border-input file:bg-card file:px-3 file:py-2" /></label>
    <p className="text-xs text-muted-foreground">PNG, JPEG or WebP, up to 5 MB.</p>
    {uploading && <p role="status" className="text-sm">Uploading…</p>}{error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {value && <CatalogueImage key={value} url={value} alt="Image preview" className="h-24 w-36" />}</div>;
}
function State({ query }) {
  if (query.isPending) return <Card className="p-5 text-sm">Loading…</Card>;
  if (query.isError) return <Card className="space-y-3 p-5"><p role="alert" className="text-sm text-destructive">{getErrorMessage(query.error)}</p><Button variant="outline" onClick={() => query.refetch()}>Retry</Button></Card>;
  return null;
}
function Search({ value, onChange, placeholder }) {
  return <Input value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="max-w-sm" />;
}
function Table({ headings, rows }) {
  return <Card className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b bg-muted/50"><tr>{headings.map(h => <th key={h} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>)}</tr></thead><tbody>{rows.length ? rows.map(({ key, cells }) => <tr key={key} className="border-b last:border-0">{cells.map((cell, i) => <td key={i} className="px-4 py-3">{cell}</td>)}</tr>) : <tr><td colSpan={headings.length} className="p-6 text-center text-muted-foreground">No records found.</td></tr>}</tbody></table></Card>;
}
function MutationError({ mutation }) {
  return mutation.isError ? <p role="alert" className="text-sm text-destructive">{getErrorMessage(mutation.error)}</p> : null;
}
export function AdminDashboard() {
  const query = useData("dashboard");
  const state = <State query={query} />;
  const metrics = [["Products", "products", Package], ["Categories", "categories", FolderTree], ["Users", "users", Users], ["Recorded requests", "requests", BarChart3]];
  return <><PageHeader title="Admin dashboard" description="Catalogue and platform activity at a glance." />
    {query.isPending || query.isError ? state : <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(([label, key, Icon]) => <Card key={key} className="p-5"><Icon className="mb-4 h-5 w-5 text-primary" /><p className="text-sm text-muted-foreground">{label}</p><p className="mt-1 text-3xl font-semibold">{query.data[key].toLocaleString()}</p></Card>)}</div>
      <Card className="mt-5 p-5"><h2 className="font-semibold">Catalogue summary</h2><p className="mt-2 text-sm text-muted-foreground">{query.data.activeProducts} active products · {query.data.products - query.data.activeProducts} drafts</p><Button asChild className="mt-4"><Link to="/admin/products">Manage products</Link></Button></Card></>}
  </>;
}

export function ProductsPage() {
  const query = useData("products");
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const deletion = useMutation({ mutationFn: id => service.remove("products", id), onSuccess: () => client.invalidateQueries({ queryKey: ["admin-commerce"] }) });
  const rows = (query.data || []).filter(p => `${p.name} ${p.sku}`.toLowerCase().includes(search.toLowerCase())).map(p => ({ key: p._id, cells: [<div className="flex items-center gap-3"><CatalogueImage url={p.imageUrl} alt={p.name} className="h-12 w-16" />{p.name}</div>, p.sku, p.category?.name || "—", p.price.toFixed(2), p.stock, p.status,
    <div className="flex gap-2"><Button asChild size="sm" variant="outline"><Link to={`/admin/products/${p._id}/edit`}>Edit</Link></Button><Button size="sm" variant="destructive" disabled={deletion.isPending} onClick={() => { if (window.confirm(`Delete ${p.name}?`)) deletion.mutate(p._id); }}>Delete</Button></div>] }));
  return <><PageHeader title="Products" description="Manage the product catalogue." actions={<Button asChild><Link to="/admin/products/create"><Plus className="h-4 w-4" /> Add product</Link></Button>} />
    <div className="mb-4"><Search value={search} onChange={setSearch} placeholder="Search name or SKU" /></div><MutationError mutation={deletion} />
    {query.isPending || query.isError ? <State query={query} /> : <Table headings={["Name", "SKU", "Category", "Price", "Stock", "Status", "Actions"]} rows={rows} />}</>;
}

function ProductForm({ initial, categories }) {
  const [form, setForm] = useState(initial || { name: "", sku: "", description: "", imageUrl: "", price: "", stock: "0", status: "draft", category: "" });
  const [uploading, setUploading] = useState(false);
  const client = useQueryClient();
  const navigate = useNavigate();
  const mutation = useMutation({ mutationFn: () => service.save("products", { ...form, category: typeof form.category === "object" ? form.category._id : form.category, price: Number(form.price), stock: Number(form.stock) }, initial?._id), onSuccess: async () => { await client.invalidateQueries({ queryKey: ["admin-commerce"] }); navigate("/admin/products"); } });
  const change = key => e => setForm(v => ({ ...v, [key]: e.target.value }));
  return <Card className="max-w-2xl p-5"><form className="space-y-4" onSubmit={e => { e.preventDefault(); mutation.mutate(); }}>
    {[["name", "Product name"], ["sku", "SKU"], ["price", "Price"], ["stock", "Stock"]].map(([key, label]) => <label key={key} className={fieldClass}>{label}<Input required type={key === "price" || key === "stock" ? "number" : "text"} min={0} step={key === "price" ? "0.01" : "1"} value={form[key]} onChange={change(key)} /></label>)}
    <label className={fieldClass}>Description<textarea className={selectClass + " min-h-24 py-2"} value={form.description || ""} onChange={change("description")} /></label>
    <ImageField value={form.imageUrl} onChange={imageUrl => setForm(v => ({ ...v, imageUrl }))} onUploading={setUploading} />
    <label className={fieldClass}>Category<select required className={selectClass} value={form.category?._id || form.category} onChange={change("category")}><option value="">Select a category</option>{categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>
    {!categories.length && <p className="text-sm">Create a category before adding products. <Link className="underline" to="/admin/categories">Go to categories</Link></p>}
    <label className={fieldClass}>Status<select className={selectClass} value={form.status} onChange={change("status")}><option value="draft">Draft</option><option value="active">Active</option></select></label>
    <MutationError mutation={mutation} /><div className="flex gap-2"><Button loading={mutation.isPending} disabled={!categories.length || uploading}>Save product</Button><Button asChild variant="outline"><Link to="/admin/products">Cancel</Link></Button></div>
  </form></Card>;
}
export function ProductEditor() {
  const { id } = useParams();
  const categories = useData("categories");
  const products = useQuery({ queryKey: ["admin-commerce", "products"], queryFn: () => service.get("products"), enabled: Boolean(id) });
  const product = products.data?.find(p => p._id === id);
  return <><PageHeader title={id ? "Edit product" : "Add product"} />{categories.isPending || categories.isError ? <State query={categories} /> : id && (products.isPending || products.isError) ? <State query={products} /> : id && !product ? <p>Product not found.</p> : <ProductForm key={id || "new"} initial={product} categories={categories.data} />}</>;
}

export function CategoriesPage() {
  const query = useData("categories");
  const client = useQueryClient();
  const [form, setForm] = useState({ name: "", description: "", imageUrl: "" });
  const [editing, setEditing] = useState(null);
  const [uploading, setUploading] = useState(false);
  const reset = () => { setEditing(null); setForm({ name: "", description: "", imageUrl: "" }); };
  const save = useMutation({ mutationFn: () => service.save("categories", form, editing), onSuccess: () => { reset(); client.invalidateQueries({ queryKey: ["admin-commerce"] }); } });
  const deletion = useMutation({ mutationFn: id => service.remove("categories", id), onSuccess: () => { reset(); client.invalidateQueries({ queryKey: ["admin-commerce"] }); } });
  const rows = (query.data || []).map(c => ({ key: c._id, cells: [<div className="flex items-center gap-3"><CatalogueImage url={c.imageUrl} alt={c.name} className="h-12 w-16" />{c.name}</div>, c.description || "—", <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => { setEditing(c._id); setForm({ name: c.name, description: c.description, imageUrl: c.imageUrl || "" }); save.reset(); }}>Edit</Button><Button size="sm" variant="destructive" disabled={deletion.isPending} onClick={() => { if (window.confirm(`Delete ${c.name}?`)) deletion.mutate(c._id); }}>Delete</Button></div>] }));
  return <><PageHeader title="Categories" description="Organize products into categories." />
    <Card className="mb-5 p-5"><form className="space-y-3" onSubmit={e => { e.preventDefault(); save.mutate(); }}><h2 className="font-semibold">{editing ? "Edit category" : "Add category"}</h2>
      <label className={fieldClass}>Name<Input required maxLength={80} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
      <label className={fieldClass}>Description<Input maxLength={500} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
      <ImageField value={form.imageUrl} onChange={imageUrl => setForm(v => ({ ...v, imageUrl }))} onUploading={setUploading} />
      <MutationError mutation={save} /><div className="flex gap-2"><Button loading={save.isPending} disabled={uploading}>{editing ? "Save changes" : "Add category"}</Button>{editing && <Button type="button" variant="outline" disabled={uploading} onClick={reset}>Cancel</Button>}</div>
    </form></Card><MutationError mutation={deletion} />{query.isPending || query.isError ? <State query={query} /> : <Table headings={["Name", "Description", "Actions"]} rows={rows} />}</>;
}

export function UsersPage() {
  const query = useData("users");
  const [search, setSearch] = useState("");
  const { id } = useParams();
  const users = query.data || [];
  const user = users.find(u => u._id === id);
  const rows = users.filter(u => `${u.name} ${u.email}`.toLowerCase().includes(search.toLowerCase())).map(u => ({ key: u._id, cells: [u.name, u.email, u.status, <Button asChild size="sm" variant="outline"><Link to={`/admin/users/${u._id}`}>View</Link></Button>] }));
  return <><PageHeader title={id ? "User details" : "Users"} description="View registered developer profiles." />{query.isPending || query.isError ? <State query={query} /> : id ? <Card className="space-y-2 p-5 text-sm">{user ? <><h2 className="text-lg font-semibold">{user.name}</h2><p>{user.email}</p><p>Status: {user.status}</p><p>Project: {user.projectName || "—"}</p><p>Technology: {user.techStack || "—"}</p></> : <p>User not found.</p>}<Button asChild variant="outline"><Link to="/admin/users">Back to users</Link></Button></Card> : <><div className="mb-4"><Search value={search} onChange={setSearch} placeholder="Search name or email" /></div><Table headings={["Name", "Email", "Status", "Details"]} rows={rows} /></>}</>;
}

export function AnalyticsPage() {
  const query = useData("analytics");
  const rows = (query.data || []).map(d => ({ key: d._id, cells: [d._id, d.total, d.successful, d.failed, d.limited] }));
  return <><PageHeader title="API monitoring" description="Recorded daily usage across the platform, for the latest 30 days with data." />{query.isPending || query.isError ? <State query={query} /> : <><DailyChart rows={query.data.map(day => ({ date: day._id, total: day.total, failed: day.failed }))} /><Table headings={["UTC date", "Requests", "Successful", "Failed", "Rate limited"]} rows={rows} /></>}</>;
}
export function SettingsPage() {
  const { user } = useAuth();
  return <><PageHeader title="Admin settings" description="Current administrator profile." /><Card className="space-y-2 p-5 text-sm"><p>Name: {user?.name || "—"}</p><p>Email: {user?.email || "—"}</p></Card></>;
}
