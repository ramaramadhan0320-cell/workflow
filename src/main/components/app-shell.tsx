import Link from "next/link";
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
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/absensi", label: "Absensi", icon: Clock },
  { href: "/detail", label: "Tasks", icon: CheckSquare },
  { href: "/payment", label: "Payment", icon: CreditCard },
  { href: "/payment-management", label: "Payment Mgmt", icon: ShieldCheck },
  { href: "/report", label: "Report", icon: FileBarChart },
  { href: "/announcement", label: "Announcement", icon: Megaphone },
  { href: "/bank-file", label: "Bank File", icon: FolderOpen },
  { href: "/integration", label: "IoT Scanner", icon: Cpu },
  { href: "/roles", label: "Roles", icon: Users },
  { href: "/profile", label: "Profile", icon: UserCircle },
];

export function AppShell({
  username,
  role,
  title,
  children,
}: {
  username: string;
  role: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-muted/30">
      <aside className="hidden w-60 shrink-0 border-r bg-background p-4 md:flex md:flex-col">
        <div className="mb-6 px-2">
          <h2 className="text-lg font-bold tracking-tight">Workflow</h2>
          <p className="text-xs text-muted-foreground">
            {username} · {role}
          </p>
        </div>
        <nav className="flex-1 space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
        <form action="/logout" method="POST" className="pt-4 border-t">
          <Button type="submit" variant="ghost" className="w-full justify-start gap-2 text-destructive">
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </form>
      </aside>
      <div className="flex-1 flex flex-col">
        <header className="flex h-14 items-center justify-between border-b bg-background px-6">
          <h1 className="text-lg font-semibold">{title}</h1>
          <span className="text-sm text-muted-foreground md:hidden">{username}</span>
        </header>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
