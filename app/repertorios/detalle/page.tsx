import { Suspense } from "react";
import RepertorioDetailClient from "./RepertorioDetailClient";

export default function RepertorioDetailPage() {
  return (
    <Suspense fallback={<p className="p-4 text-slate-700">Cargando repertorio…</p>}>
      <RepertorioDetailClient />
    </Suspense>
  );
}
