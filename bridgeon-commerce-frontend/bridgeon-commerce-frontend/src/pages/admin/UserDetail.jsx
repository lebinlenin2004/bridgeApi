import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { RequestLogTable } from "@/components/common/RequestLogTable";
import api, { getErrorMessage } from "@/services/api";

export function UserDetail({ id }) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: ["admin-commerce", "user", id], queryFn: () => api.get(`/admin/users/${id}`).then((r) => r.data.data) });
  const onSuccess = () => client.invalidateQueries({ queryKey: ["admin-commerce"] });
  const update = useMutation({ mutationFn: (changes) => api.patch(`/admin/users/${id}/status`, changes), onSuccess });
  const revoke = useMutation({ mutationFn: (keyId) => api.post(`/admin/users/${id}/api-keys/${keyId}/revoke`), onSuccess });
  const error = query.error || update.error || revoke.error;
  const back = <Button asChild variant="outline"><Link to="/admin/users">Back to users</Link></Button>;

  if (!query.data) return <Card className="space-y-3 p-5 text-sm">{error ? <p role="alert" className="text-destructive">{getErrorMessage(error)}</p> : <p>Loading…</p>}{back}</Card>;
  const { user, keys, limits } = query.data;
  const suspended = user.status === "suspended";

  return (
    <div className="space-y-5">
      {error && <p role="alert" className="text-sm text-destructive">{getErrorMessage(error)}</p>}
      <Card className="space-y-2 p-5 text-sm">
        <h2 className="text-lg font-semibold">{user.name}</h2>
        <p>{user.email}</p>
        <p>Account: {user.status}</p>
        <p>API access: {user.apiAccessEnabled ? "enabled" : "disabled"}</p>
        <p>Project: {user.projectName || "—"}</p>
        <p>Technology: {user.techStack || "—"}</p>
        {limits && <p>Limits: {limits.perMinute}/minute, {limits.daily}/day</p>}
        <div className="flex flex-wrap gap-2 pt-2">
          <Button variant={suspended ? "default" : "destructive"} disabled={update.isPending} onClick={() => { if (suspended || window.confirm(`Suspend ${user.name}? They will be signed out and their key will stop working.`)) update.mutate({ status: suspended ? "active" : "suspended" }); }}>{suspended ? "Reactivate account" : "Suspend account"}</Button>
          <Button variant="outline" disabled={update.isPending} onClick={() => update.mutate({ apiAccessEnabled: !user.apiAccessEnabled })}>{user.apiAccessEnabled ? "Disable API access" : "Enable API access"}</Button>
          {back}
        </div>
      </Card>
      <Card className="p-5 text-sm">
        <h2 className="mb-3 font-semibold">API keys</h2>
        {keys.length ? keys.map((k) => <div key={k.id} className="flex flex-wrap items-center gap-3 border-b py-2 last:border-0">
          <code className="mr-auto text-xs">{k.maskedKey}</code><span>{k.status}</span>
          {k.status === "active" && <Button size="sm" variant="destructive" disabled={revoke.isPending} onClick={() => { if (window.confirm("Revoke this user’s key?")) revoke.mutate(k.id); }}>Revoke</Button>}
        </div>) : <p className="text-muted-foreground">No API keys.</p>}
      </Card>
      <RequestLogTable url={`/admin/logs?userId=${id}`} queryKey={["admin-commerce", "logs", id]} />
    </div>
  );
}
