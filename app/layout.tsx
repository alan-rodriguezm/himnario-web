import type { Metadata } from "next";
import Link from "next/link";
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

        <header className="border-b border-slate-800 bg-slate-900 text-slate-100">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
              >
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-md bg-white text-slate-900"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="h-5 w-5"
                  >
                    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                  </svg>
                </span>
                <span className="text-lg font-semibold tracking-tight text-white">
                  Himnario Digital
                </span>
              </Link>
              <span className="hidden rounded-full border border-slate-700 px-2 py-0.5 text-xs text-slate-300 sm:inline-block">
                269 himnos con acordes
              </span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:gap-4">
              <Navigation />
              <div className="flex flex-wrap items-center gap-3">
                <ScreenWakeLockButton />
                <AuthStatus />
              </div>
            </div>
          </div>
        </header>

        <main id="main-content" className="mx-auto max-w-7xl px-4 py-6">{children}</main>

        <footer className="border-t border-slate-300 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-4 text-sm text-slate-600">
            <p>Himnario Digital — 269 himnos del catálogo</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
