import type { Metadata } from "next";
import type { ReactNode } from "react";
import AuthStatus from "@/components/AuthStatus";
import Navigation from "@/components/Navigation";
import ScreenWakeLockButton from "@/components/ScreenWakeLockButton";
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
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-blue-700 focus:px-4 focus:py-2 focus:text-white"
        >
          Saltar al contenido
        </a>

        <header className="border-b border-slate-300 bg-white">
          <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Himnario Digital
              </p>
              <p className="mt-1 text-sm text-slate-600">Catálogo de 269 himnos con acordes</p>
            </div>
            <div className="flex flex-col gap-3 sm:items-end">
              <Navigation />
              <AuthStatus />
              <ScreenWakeLockButton />
            </div>
          </div>
        </header>

        <main id="main-content" className="mx-auto max-w-5xl px-4 py-6">{children}</main>

        <footer className="border-t border-slate-300 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-4 text-sm text-slate-600">
            <p>Himnario Digital — 269 himnos del catálogo</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
