import { Card } from "@/components/ui/card";

export function DailyChart({ rows }) {
  const days = [...rows].sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
  if (!days.length) return null;
  const max = Math.max(1, ...days.map(day => day.total));
  return <Card className="mb-5 p-5"><figure>
    <figcaption className="mb-4"><h2 className="font-semibold">Daily requests</h2><p className="text-xs text-muted-foreground">Latest 14 recorded days · UTC</p></figcaption>
    <div className="flex h-40 items-end gap-1 sm:gap-2" role="img" aria-label={days.map(day => `${day.date}: ${day.total} requests, ${day.failed} failed`).join("; ")}>
      {days.map(day => <div key={day.date} className="flex h-full min-w-0 flex-1 flex-col justify-end" title={`${day.date}: ${day.total} requests, ${day.failed} failed`}>
        <div className="flex min-h-0 flex-col justify-end" style={{ height: `${day.total / max * 100}%` }}>
          <div className="bg-destructive/70" style={{ flex: day.total ? day.failed / day.total : 0 }} />
          <div className="rounded-t-sm bg-primary" style={{ flex: day.total ? Math.max(0, day.total - day.failed) / day.total : 0 }} />
        </div>
      </div>)}
    </div>
    <p className="mt-3 flex items-center gap-4 text-xs text-muted-foreground"><span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-primary" />Requests</span><span><i className="mr-1 inline-block h-2 w-2 rounded-sm bg-destructive/70" />Failed</span></p>
  </figure></Card>;
}
