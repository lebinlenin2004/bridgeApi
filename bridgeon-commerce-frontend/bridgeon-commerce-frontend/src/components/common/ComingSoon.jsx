import { Construction } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "./PageHeader";

/** Temporary body for routes whose module hasn't been built yet. */
export function ComingSoon({ title, description, phase }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card className="grid place-items-center gap-2 p-12 text-center">
        <Construction className="h-6 w-6 text-muted-foreground" aria-hidden />
        <p className="font-medium">This page is built in {phase}</p>
        <p className="max-w-sm text-sm text-muted-foreground">The route, layout and access rules are already in place.</p>
      </Card>
    </>
  );
}
