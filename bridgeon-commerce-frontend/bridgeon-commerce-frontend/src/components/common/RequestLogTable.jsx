import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import api, { getErrorMessage } from "@/services/api";

/** Paged request log. `url` is the user or admin endpoint; `showUser` adds the account column. */
export function RequestLogTable({ url, queryKey, showUser = false }) {
  const [page, setPage] = useState(1);
  const [outcome, setOutcome] = useState("");
  const query = useQuery({
    queryKey: [...queryKey, page, outcome],
    queryFn: () => api.get(url, { params: { page, outcome: outcome || undefined } }).then((r) => r.data),
    placeholderData: keepPreviousData,
  });
  const logs = query.data?.data || [];
  const pages = query.data?.pagination.pages || 1;
  const headings = ["Time", ...(showUser ? ["User"] : []), "Request", "Status", "Duration", "Key"];

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-lg font-semibold">Requests</h2>
        <select aria-label="Filter by outcome" className="h-10 rounded-lg border border-input bg-card px-3 text-sm" value={outcome} onChange={(e) => { setOutcome(e.target.value); setPage(1); }}>
          <option value="">All outcomes</option><option value="success">Successful</option><option value="failed">Failed</option><option value="limited">Rate limited</option>
        </select>
        <Button variant="outline" onClick={() => query.refetch()}>Refresh</Button>
      </div>
      {query.isError && <p role="alert" className="text-sm text-destructive">{getErrorMessage(query.error)}</p>}
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/50"><tr>{headings.map((h) => <th key={h} className="whitespace-nowrap px-4 py-3 font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {logs.length ? logs.map((log) => (
              <tr key={log._id} className="border-b last:border-0">
                <td className="whitespace-nowrap px-4 py-3">{new Date(log.createdAt).toLocaleString()}</td>
                {showUser && <td className="px-4 py-3">{log.userId?.email || "Deleted user"}</td>}
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{log.method} {log.path}</td>
                <td className={`px-4 py-3 ${log.statusCode >= 400 ? "text-destructive" : ""}`}>{log.statusCode}</td>
                <td className="whitespace-nowrap px-4 py-3">{log.durationMs} ms</td>
                <td className="px-4 py-3 font-mono text-xs">{log.keyPrefix}…</td>
              </tr>
            )) : <tr><td colSpan={headings.length} className="p-6 text-center text-muted-foreground">{query.isPending ? "Loading…" : "No requests found."}</td></tr>}
          </tbody>
        </table>
      </Card>
      <div className="flex items-center justify-end gap-3 text-sm">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
        <span>Page {page} of {pages}</span>
        <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
      </div>
    </section>
  );
}
