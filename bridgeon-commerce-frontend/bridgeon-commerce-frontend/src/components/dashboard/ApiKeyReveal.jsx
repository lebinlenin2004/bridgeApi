import { useState } from "react";
import { Check, Copy, KeyRound, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";

const exampleFor = (key) => `fetch("${import.meta.env.VITE_API_BASE_URL}/products?limit=10", {
  headers: { "x-api-key": "${key}" },
})
  .then((res) => res.json())
  .then(console.log);`;

/** Shows the full key once. Dismissing it removes it from memory for good. */
export function ApiKeyReveal({ apiKey, onDismiss }) {
  const key = useCopyToClipboard();
  const code = useCopyToClipboard();
  const [saved, setSaved] = useState(false);

  return (
    <Card className="border-primary/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-primary" aria-hidden /> Your API key
        </CardTitle>
        <CardDescription>Copy it now and store it somewhere safe. After you leave this page, only a masked version is shown.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap rounded-lg border bg-muted px-3 py-2.5 font-mono text-sm" aria-label="API key">
            {apiKey}
          </code>
          <Button variant="outline" onClick={() => key.copy(apiKey)}>
            {key.copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {key.copied ? "Copied" : "Copy"}
          </Button>
        </div>

        <div className="flex items-start gap-2 rounded-lg bg-secondary p-3 text-sm">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          <span>If you lose this key, you'll need to regenerate it, which invalidates the old one immediately.</span>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">Make your first request</p>
          <p className="mb-3 text-sm text-muted-foreground">Send the key in the x-api-key header on every request.</p>
          <div className="relative">
            <pre className="overflow-x-auto rounded-lg border bg-muted p-4 pr-12 font-mono text-xs leading-relaxed">{exampleFor(apiKey)}</pre>
            <Button variant="ghost" size="icon" className="absolute right-2 top-2" onClick={() => code.copy(exampleFor(apiKey))} aria-label="Copy example">
              {code.copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="h-4 w-4 rounded border-input accent-[hsl(var(--primary))]" />
            I've saved my API key
          </label>
          <Button disabled={!saved} onClick={onDismiss}>
            Done
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
