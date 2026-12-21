import { useState } from "react";
import { ImageIcon } from "lucide-react";
import { cn } from "@/utils/cn";

export function catalogueImageUrl(value) {
  if (!value) return "";
  if (/^\/(catalogue-images|uploads)\//.test(value)) {
    const base = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
    try { return new URL(value, base).href; } catch { return ""; }
  }
  return /^https?:\/\//i.test(value) ? value : "";
}

export function CatalogueImage({ url, alt = "", className }) {
  const [failedUrl, setFailedUrl] = useState("");
  const src = catalogueImageUrl(url);
  return src && failedUrl !== src
    ? <img src={src} alt={alt} onError={() => setFailedUrl(src)} className={cn("rounded-lg object-cover", className)} />
    : <div aria-label={alt || "Image unavailable"} className={cn("grid place-items-center rounded-lg bg-muted text-muted-foreground", className)}><ImageIcon className="h-5 w-5" /></div>;
}
