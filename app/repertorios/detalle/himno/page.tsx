import { Suspense } from "react";
import RepertoireHymnClient from "./RepertoireHymnClient";

export default function RepertoireHymnPage() {
  return (
    <Suspense fallback={<p className="p-4 text-muted-foreground" role="status">Cargando himno…</p>}>
      <RepertoireHymnClient />
    </Suspense>
  );
}
