import { useState } from "react";
import { BookOpen, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { Input } from "@/components/ui/input";

const endpoints = [
  {
    method: "GET",
    path: "/products",
    description: "List active products with their category, price, stock and image URL.",
    response: { success: true, message: "OK", data: [{ name: "Wireless Mouse", sku: "DEMO-EL-01", price: 24.99, stock: 45, status: "active", imageUrl: "/catalogue-images/demo-el-01.svg", category: { name: "Electronics" } }] },
  },
  {
    method: "GET",
    path: "/categories",
    description: "List catalogue categories and their image URLs.",
    response: { success: true, message: "OK", data: [{ name: "Electronics", description: "Everyday electronic accessories.", imageUrl: "/catalogue-images/electronics.svg" }] },
  },
];

export default function DocumentationPage() {
  const [selected, setSelected] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const endpoint = endpoints[selected];
  const baseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

  async function runRequest() {
    setPending(true);
    setError("");
    setResult(null);
    try {
      // Plain fetch: a rejected API key must not sign the dashboard session out.
      const response = await fetch(`${baseUrl.replace(/\/$/, "")}${endpoint.path}`, { headers: { "x-api-key": apiKey.trim() } });
      const body = await response.json();
      setResult(body);
      if (!response.ok) setError(`${response.status}: ${body.message}`);
    } catch {
      setError("Can't reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

  function selectEndpoint(index) {
    setSelected(index);
    setResult(null);
    setError("");
  }

  return (
    <>
      <PageHeader title="Commerce API documentation" description="Browse product and category endpoints, inspect examples, and send live requests." />
      <div className="grid gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
        <Card className="h-fit p-3">
          <div className="mb-3 flex items-center gap-2 px-2 text-sm font-semibold"><BookOpen className="h-4 w-4" /> Endpoints</div>
          <div className="space-y-1">
            {endpoints.map((item, index) => (
              <button key={item.method + item.path} type="button" disabled={pending} onClick={() => selectEndpoint(index)} aria-pressed={selected === index}
                className={`flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm ${selected === index ? "bg-accent text-accent-foreground" : "hover:bg-muted"}`}>
                <span className="font-mono text-xs font-semibold">{item.method}</span><span>{item.path}</span>
              </button>
            ))}
          </div>
        </Card>
        <Card className="min-w-0 space-y-5 p-5">
          <div>
            <p className="font-mono text-sm font-semibold">{endpoint.method} {endpoint.path}</p>
            <p className="mt-2 text-sm text-muted-foreground">{endpoint.description}</p>
          </div>
          <div>
            <h2 className="mb-2 text-sm font-semibold">Request URL</h2>
            <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs">{baseUrl.replace(/\/$/, "")}{endpoint.path}</pre>
          </div>
          {endpoint.body && <div><h2 className="mb-2 text-sm font-semibold">Example request body</h2><pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify(endpoint.body, null, 2)}</pre></div>}
          <div><h2 className="mb-2 text-sm font-semibold">Example response</h2><pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify(endpoint.response, null, 2)}</pre></div>
          <p className="text-sm text-muted-foreground">Image URLs may be absolute or relative to the API server. Resolve relative paths against the server origin, for example <code>{new URL(baseUrl, window.location.origin).origin}/uploads/…</code>.</p>
          {endpoint.method === "GET" && <div className="space-y-3">
            <label className="block max-w-md space-y-1 text-sm font-medium">Your API key
              <Input type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="brg_live_…" />
            </label>
            <p className="text-sm text-muted-foreground">Sent in the x-api-key header. The request counts toward your limits and appears in API activity.</p>
            <Button type="button" onClick={runRequest} loading={pending} disabled={!apiKey.trim()}><Play className="h-4 w-4" /> Send request</Button>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {result && <pre aria-live="polite" className="overflow-x-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify(result, null, 2)}</pre>}
          </div>}
        </Card>
      </div>
    </>
  );
}
