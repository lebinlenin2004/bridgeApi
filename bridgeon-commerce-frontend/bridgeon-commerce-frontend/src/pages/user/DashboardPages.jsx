import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/contexts/AuthContext";
import { dashboardService } from "@/services/dashboard.service";
import { getErrorMessage } from "@/services/api";
import { DailyChart } from "@/components/common/DailyChart";
import { RequestLogTable } from "@/components/common/RequestLogTable";

export function useDashboardData(resource) {
  const { user } = useAuth();
  return useQuery({ queryKey: ["user-dashboard", user?.id, resource], queryFn: () => dashboardService.get(resource), enabled: Boolean(user?.id) });
}
export function QueryState({ query }) {
  if (query.isPending) return <Card className="p-5 text-sm">Loading…</Card>;
  if (query.isError) return <Card className="space-y-3 p-5"><p role="alert" className="text-sm text-destructive">{getErrorMessage(query.error)}</p><Button variant="outline" onClick={() => query.refetch()}>Retry</Button></Card>;
  return null;
}
function ProfileForm({ user }) {
  const [form, setForm] = useState({ name: user.name || "", projectName: user.projectName || "", techStack: user.techStack || "" });
  const { user: currentUser, setUser } = useAuth();
  const client = useQueryClient();
  const mutation = useMutation({ mutationFn: () => dashboardService.updateProfile(form), onSuccess: updated => {
    setUser(updated);
    client.setQueryData(["user-dashboard", currentUser?.id, "profile"], { user: updated });
    toast.success("Profile updated");
  } });
  return <Card className="max-w-xl p-5"><form className="space-y-4" onSubmit={e => { e.preventDefault(); mutation.mutate(); }}>
    <p className="text-sm text-muted-foreground">Email: {user.email}</p>
    {[["name", "Full name", 80], ["projectName", "Project name", 80], ["techStack", "Technology stack", 120]].map(([key, label, max]) => <label key={key} className="block space-y-1 text-sm font-medium">{label}<Input required={key === "name"} minLength={key === "name" ? 2 : undefined} maxLength={max} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} /></label>)}
    {mutation.isError && <p role="alert" className="text-sm text-destructive">{getErrorMessage(mutation.error)}</p>}
    <Button loading={mutation.isPending}>Save profile</Button>
  </form></Card>;
}
export function ProfilePage() {
  const query = useDashboardData("profile");
  return <><PageHeader title="Profile settings" description="Update your project and profile details." />{query.isPending || query.isError ? <QueryState query={query} /> : <ProfileForm user={query.data.user} />}</>;
}
export function ActivityPage() {
  const { user } = useAuth();
  return <><PageHeader title="API activity" description="Each request made with your API key." /><RequestLogTable url="/user/logs" queryKey={["user-dashboard", user?.id, "logs"]} /></>;
}
export function UsagePage() {
  const query = useDashboardData("usage");
  const rows = query.data || [];
  const total = rows.reduce((sum, row) => sum + row.totalRequests, 0);
  const failed = rows.reduce((sum, row) => sum + row.failedRequests, 0);
  return <><PageHeader title="Usage statistics" description="Recorded daily request totals for the last 30 days (UTC)." />
    {query.isPending || query.isError ? <QueryState query={query} /> : <>
      <div className="mb-5 grid gap-4 sm:grid-cols-2"><Card className="p-5"><p className="text-sm text-muted-foreground">Total requests</p><p className="text-3xl font-semibold">{total.toLocaleString()}</p></Card><Card className="p-5"><p className="text-sm text-muted-foreground">Failed requests</p><p className="text-3xl font-semibold">{failed.toLocaleString()}</p></Card></div>
      <DailyChart rows={rows.map(row => ({ date: row.date, total: row.totalRequests, failed: row.failedRequests }))} />
      <Card className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b bg-muted/50"><tr>{["Date", "Total", "Successful", "Failed", "Rate limited"].map(h => <th key={h} className="whitespace-nowrap px-4 py-3">{h}</th>)}</tr></thead><tbody>{rows.length ? rows.map(row => <tr key={row.date} className="border-b last:border-0">{[row.date, row.totalRequests, row.successfulRequests, row.failedRequests, row.rateLimitedRequests].map((v, i) => <td key={i} className="px-4 py-3">{v}</td>)}</tr>) : <tr><td colSpan={5} className="p-5 text-muted-foreground">No usage recorded in this period.</td></tr>}</tbody></table></Card>
    </>}
  </>;
}
