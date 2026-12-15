import type { Metadata } from "next";
import type { ReactNode } from "react";
import AuthStatus from "@/components/AuthStatus";
import "./globals.css";

export const metadata: Metadata = {
  title: "Himnario Digital",
  description: "Catálogo de 269 himnos con acordes",
  authors: [{ name: "Himnario Digital" }],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <a
          href="#hymn-display"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-blue-700 focus:px-4 focus:py-2 focus:text-white"
        >
          Saltar al contenido
        </a>

        <header className="border-b border-slate-300 bg-white">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-5">
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Himnario Digital
              </h1>
              <p className="mt-1 text-slate-600">Catálogo de 269 himnos con acordes</p>
            </div>
            <div className="flex items-center gap-4">
              <nav aria-label="Principal" className="flex gap-3 text-sm">
                <a className="text-blue-700 underline underline-offset-2" href="/">Himnos</a>
                <a className="text-blue-700 underline underline-offset-2" href="/repertorios">Repertorios</a>
              </nav>
              <AuthStatus />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>

        <footer className="border-t border-slate-300 bg-white">
          <div className="mx-auto max-w-3xl px-4 py-4 text-sm text-slate-600">
            <p>Himnario Digital — 269 himnos del catálogo</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
