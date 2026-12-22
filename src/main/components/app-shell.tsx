"use client";

import { useState } from "react";
import { Building2, LogOut, PanelLeft, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarNav } from "@/components/sidebar-nav";

export function AppShell({
  username,
  role,
  title,
  subtitle,
  children,
}: {
  username: string;
  role: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const initials = username.slice(0, 2).toUpperCase();

  function handleToggle() {
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setMobileOpen((prev) => !prev);
    } else {
      setDesktopOpen((prev) => !prev);
    }
  }

  const sidebarContent = (
    <>
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-white">Workflow ERP</p>
            <p className="text-[11px] text-slate-400">Enterprise Operations</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-white md:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <SidebarNav role={role} onNavigate={() => setMobileOpen(false)} />
      </div>

      <div className="border-t border-slate-800 p-3">
        <div className="mb-2 flex items-center gap-2.5 rounded-md bg-slate-900 px-3 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600/20 text-xs font-bold text-blue-400">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{username}</p>
            <p className="truncate text-[11px] capitalize text-slate-400">{role}</p>
          </div>
        </div>
        <form action="/logout" method="POST">
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-2 text-slate-300 hover:bg-red-950/50 hover:text-red-400"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </form>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop collapsible sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-slate-800 bg-slate-950 text-slate-100 transition-all duration-200 md:flex ${
          desktopOpen ? "w-64" : "w-0 overflow-hidden border-r-0"
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col bg-slate-950 text-slate-100 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b bg-white/95 px-4 sm:px-6 backdrop-blur">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleToggle}
              aria-label="Toggle sidebar"
              className="text-slate-600 hover:text-slate-900"
            >
              <PanelLeft className="h-5 w-5" />
            </Button>
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span>Workflow ERP</span>
                <span>/</span>
                <span className="font-medium text-slate-900">{title}</span>
              </div>
              <h1 className="text-lg font-semibold tracking-tight text-slate-900">{title}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {subtitle && (
              <span className="hidden text-xs text-slate-500 sm:inline">{subtitle}</span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Online
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
