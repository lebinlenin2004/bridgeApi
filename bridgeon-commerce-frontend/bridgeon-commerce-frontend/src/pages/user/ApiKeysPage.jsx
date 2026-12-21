import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { ApiKeyReveal } from "@/components/dashboard/ApiKeyReveal";
import api, { getErrorMessage } from "@/services/api";
import { QueryState, useDashboardData } from "./DashboardPages";

const date = (value) => (value ? new Date(value).toLocaleDateString() : "—");

export default function ApiKeysPage() {
  const query = useDashboardData("api-keys");
  const client = useQueryClient();
  const [rawKey, setRawKey] = useState(null);
  const refresh = () => client.invalidateQueries({ queryKey: ["user-dashboard"] });
  const create = useMutation({ mutationFn: () => api.post("/user/api-keys").then((r) => r.data.data), onSuccess: (data) => { setRawKey(data.apiKey); refresh(); } });
  const revoke = useMutation({ mutationFn: (id) => api.delete(`/user/api-keys/${id}`), onSuccess: () => { setRawKey(null); refresh(); } });
  const keys = query.data?.keys || [];
  const hasActive = keys.some((k) => k.status === "active");
  const busy = create.isPending || revoke.isPending;
  const error = create.error || revoke.error;

  return (
    <>
      <PageHeader
        title="API keys"
        description="You have one active key at a time."
        actions={<Button loading={create.isPending} disabled={busy || query.isPending} onClick={() => { if (!hasActive || window.confirm("Regenerate your API key? The current key stops working immediately.")) create.mutate(); }}>{hasActive ? "Regenerate key" : "Create key"}</Button>}
      />
      {error && <p role="alert" className="mb-4 text-sm text-destructive">{getErrorMessage(error)}</p>}
      {rawKey && <div className="mb-6"><ApiKeyReveal key={rawKey} apiKey={rawKey} onDismiss={() => setRawKey(null)} /></div>}
      {query.isPending || query.isError ? <QueryState query={query} /> : <>
        {query.data.limits && <p className="mb-4 text-sm text-muted-foreground">Limits: {query.data.limits.perMinute} requests per minute, {query.data.limits.daily} per day (UTC).</p>}
        <Card className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/50"><tr>{["Key", "Status", "Created", "Expires", "Last used", ""].map((h) => <th key={h} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>{keys.length ? keys.map((k) => <tr key={k.id} className="border-b last:border-0">
            <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{k.maskedKey}</td>
            <td className="px-4 py-3" title={k.revokedReason || undefined}>{k.status}</td>
            <td className="px-4 py-3">{date(k.createdAt)}</td>
            <td className="px-4 py-3">{date(k.expiresAt)}</td>
            <td className="px-4 py-3">{date(k.lastUsedAt)}</td>
            <td className="px-4 py-3">{k.status === "active" && <Button size="sm" variant="destructive" disabled={busy} onClick={() => { if (window.confirm("Revoke this key? Apps using it will stop working.")) revoke.mutate(k.id); }}>Revoke</Button>}</td>
          </tr>) : <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No API keys yet.</td></tr>}</tbody>
        </table></Card>
      </>}
    </>
  );
}
