"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Clock,
  CheckSquare,
  CreditCard,
  ShieldCheck,
  FileBarChart,
  Megaphone,
  FolderOpen,
  Cpu,
  Users,
  UserCircle,
  Blocks,
  Globe,
  Package,
} from "lucide-react";

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, adminOnly: false }],
  },
  {
    label: "Operations",
    items: [
      { href: "/detail", label: "Task Management", icon: CheckSquare, adminOnly: false },
      { href: "/warehouse", label: "Stok Gudang", icon: Package, adminOnly: false },
      { href: "/absensi", label: "Attendance", icon: Clock, adminOnly: false },
      { href: "/integration", label: "IoT Scanner", icon: Cpu, adminOnly: true },
    ],
  },
  {
    label: "Finance & HR",
    items: [
      { href: "/payment", label: "Payroll & Slip", icon: CreditCard, adminOnly: false },
      { href: "/payment-management", label: "Payment Mgmt", icon: ShieldCheck, adminOnly: true },
      { href: "/report", label: "Financial Report", icon: FileBarChart, adminOnly: true },
    ],
  },
  {
    label: "Organization",
    items: [
      { href: "/announcement", label: "Announcements", icon: Megaphone, adminOnly: false },
      { href: "/bank-file", label: "Document Vault", icon: FolderOpen, adminOnly: false },
      { href: "/roles", label: "Users & Roles", icon: Users, adminOnly: true },
      { href: "/modules", label: "Modular Apps", icon: Blocks, adminOnly: true },
      { href: "/profile", label: "My Profile", icon: UserCircle, adminOnly: false },
    ],
  },
];

interface CustomMod {
  id: number;
  name: string;
  slug: string;
}

export function SidebarNav({ role, onNavigate }: { role: string; onNavigate?: () => void }) {
  const pathname = usePathname();
  const isAdmin = ["admin", "owner"].includes(role.toLowerCase());
  const [customMods, setCustomMods] = useState<CustomMod[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      const res = await fetch("/api/modules").catch(() => null);
      if (!res || !res.ok) return;
      const json = await res.json().catch(() => ({}));
      if (active && Array.isArray(json.data)) setCustomMods(json.data);
    }
    load();
    window.addEventListener("modules-updated", load);
    return () => {
      active = false;
      window.removeEventListener("modules-updated", load);
    };
  }, []);

  return (
    <nav className="flex-1 space-y-5 overflow-y-auto py-2">
      {NAV_GROUPS.map((group) => (
        <div key={group.label} className="space-y-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {group.label}
          </p>
          {group.items
            .filter((item) => !("adminOnly" in item && item.adminOnly && !isAdmin))
            .map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-slate-800 text-white shadow-xs"
                    : "text-slate-300 hover:bg-slate-900 hover:text-white"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-blue-400" : "text-slate-400"}`} />
                {label}
              </Link>
            );
          })}
        </div>
      ))}

      {customMods.length > 0 && (
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Custom Modules
          </p>
          {customMods.map((m) => {
            const href = `/m/${m.slug}`;
            const active = pathname === href;
            return (
              <Link
                key={m.id}
                href={href}
                onClick={onNavigate}
                className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-slate-800 text-white shadow-xs"
                    : "text-slate-300 hover:bg-slate-900 hover:text-white"
                }`}
              >
                <Globe className={`h-4 w-4 ${active ? "text-blue-400" : "text-slate-400"}`} />
                <span className="truncate">{m.name}</span>
              </Link>
            );
          })}
        </div>
      )}
    </nav>
  );
}
