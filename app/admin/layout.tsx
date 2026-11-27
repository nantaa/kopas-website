import type { ReactNode } from "react";
import Link from "next/link";
import { getAuthenticatedAdmin } from "@/lib/admin-auth";
import { logoutAdminAction } from "./actions";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getAuthenticatedAdmin();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg)]">
      {user && (
        <header className="border-b border-[var(--color-border)] bg-[var(--color-ink)] text-white">
          <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-4 px-4 py-3 md:px-6">
            <div className="flex flex-wrap items-center gap-6">
              <Link href="/admin" className="font-display text-base font-bold text-white">
                Kode Pagi Studio · Admin
              </Link>
              <nav aria-label="Admin" className="flex flex-wrap items-center gap-4 text-sm">
                <Link href="/admin" className="text-[var(--color-bg-warm)] hover:underline">
                  Dashboard
                </Link>
                <Link href="/admin/quotes" className="text-[var(--color-bg-warm)] hover:underline">
                  Quotes
                </Link>
                <Link href="/admin/packages" className="text-[var(--color-bg-warm)] hover:underline">
                  Packages
                </Link>
                <Link href="/admin/addons" className="text-[var(--color-bg-warm)] hover:underline">
                  Add-ons
                </Link>
              </nav>
            </div>

            <form action={logoutAdminAction}>
              <button
                type="submit"
                className="min-h-[40px] rounded-[8px] border border-white/40 px-3 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
              >
                Sign out
              </button>
            </form>
          </div>
        </header>
      )}
      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-8 md:px-6">{children}</main>
    </div>
  );
}

