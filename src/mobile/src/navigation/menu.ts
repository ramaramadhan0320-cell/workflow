import {
  Archive,
  Blocks,
  Clock,
  Cpu,
  CreditCard,
  FileBarChart,
  LayoutDashboard,
  ListTodo,
  Megaphone,
  Package,
  User,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native'

export interface MenuItem {
  slug: string
  label: string
  icon: LucideIcon
  // Only the dashboard has a mobile screen so far; the rest open a clearly
  // labelled "coming soon" destination instead of pretending to work.
  built?: boolean
}

export interface MenuSection {
  label: string
  items: MenuItem[]
}

export const menuSections: MenuSection[] = [
  {
    label: 'OVERVIEW',
    items: [{ slug: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, built: true }],
  },
  {
    label: 'OPERATIONS',
    items: [
      { slug: 'task-management', label: 'Task Management', icon: ListTodo, built: true },
      { slug: 'warehouse', label: 'Stok Gudang', icon: Package, built: true },
      { slug: 'attendance', label: 'Attendance', icon: Clock, built: true },
      { slug: 'iot-hub', label: 'IoT Hub', icon: Cpu, built: true },
    ],
  },
  {
    label: 'FINANCE & HR',
    items: [
      { slug: 'payroll', label: 'Payroll & Slip', icon: Wallet, built: true },
      { slug: 'payment-management', label: 'Payment Mgmt', icon: CreditCard, built: true },
      { slug: 'financial-report', label: 'Financial Report', icon: FileBarChart, built: true },
    ],
  },
  {
    label: 'ORGANIZATION',
    items: [
      { slug: 'announcements', label: 'Announcements', icon: Megaphone, built: true },
      { slug: 'document-vault', label: 'Document Vault', icon: Archive, built: true },
      { slug: 'users-roles', label: 'Users & Roles', icon: Users, built: true },
      { slug: 'modular-apps', label: 'Modular Apps', icon: Blocks, built: true },
      { slug: 'my-profile', label: 'My Profile', icon: User, built: true },
    ],
  },
]

export function findMenuItem(slug: string): MenuItem | undefined {
  return menuSections.flatMap((section) => section.items).find((item) => item.slug === slug)
}
