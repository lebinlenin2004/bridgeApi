import { useCallback, useState } from "react";
import { toast } from "sonner";

export function useCopyToClipboard(resetMs = 2000) {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(
    async (text) => {
      try {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        toast.success("Copied to clipboard");
        setTimeout(() => setCopied(false), resetMs);
      } catch {
        toast.error("Couldn't copy. Select the text and copy it manually.");
      }
    },
    [resetMs]
  );

  return { copied, copy };
}
