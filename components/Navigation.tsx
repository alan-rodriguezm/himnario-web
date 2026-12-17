"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getSession, isAdmin } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/client";

type NavItem = {
  href: string;
  label: string;
  adminOnly?: boolean;
};

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Himnario" },
  { href: "/repertorios", label: "Repertorios" },
  { href: "/admin/himnos", label: "Administrar himnos", adminOnly: true },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Navigation() {
  const pathname = usePathname();
  const [admin, setAdmin] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    const load = async () => {
      try {
        const session = await getSession();
        if (!session?.user) {
          setAdmin(false);
          return;
        }
        setAdmin(await isAdmin());
      } catch {
        setAdmin(false);
      } finally {
        setReady(true);
      }
    };

    void load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      void load();
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  const items = NAV_ITEMS.filter((item) => !item.adminOnly || admin);

  return (
    <nav aria-label="Principal">
      <ul className="flex flex-wrap items-center gap-1 sm:gap-2">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={[
                  "inline-flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium underline-offset-2 transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2",
                  active
                    ? "bg-blue-50 text-blue-800 underline"
                    : "text-slate-700 hover:bg-slate-100 hover:text-slate-900",
                ].join(" ")}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
        {!ready ? (
          <li aria-hidden="true" className="h-11 w-1" />
        ) : null}
      </ul>
    </nav>
  );
}
