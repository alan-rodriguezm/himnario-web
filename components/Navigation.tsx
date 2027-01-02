"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { isSuperAdmin } from "@/lib/supabase/auth";
import { cn } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
};

const BASE_NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Himnario" },
  { href: "/repertorios", label: "Repertorios" },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function Navigation() {
  const pathname = usePathname();
  const [superAdmin, setSuperAdmin] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void isSuperAdmin()
      .then((ok) => {
        if (!cancelled) setSuperAdmin(ok);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // "Usuarios" es exclusivo de superadministrador (FR-002/FR-003).
  const items: NavItem[] = superAdmin
    ? [...BASE_NAV_ITEMS, { href: "/usuarios", label: "Usuarios" }]
    : BASE_NAV_ITEMS;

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
                className={cn(
                  "inline-flex min-h-11 items-center rounded-md px-3 py-2 text-sm font-medium underline-offset-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-header-foreground focus-visible:ring-offset-2",
                  active
                    ? "bg-header-foreground/15 text-header-foreground underline"
                    : "text-header-foreground/70 hover:bg-header-foreground/10 hover:text-header-foreground"
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
