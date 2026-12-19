// Mock data mirrors what the reference app shows for the admin account.
// It is placeholder content for the prototype, not invented people or metrics.

export type TaskStatus = 'Pending' | 'Payment Pending' | 'Proses' | 'Finishing' | 'Done'

export const taskStatuses: TaskStatus[] = ['Pending', 'Payment Pending', 'Proses', 'Finishing', 'Done']

export interface Task {
  id: number
  name: string
  consumer: string
  entryDate: string
  status: TaskStatus
  paymentConfirmed?: boolean
}

export interface Announcement {
  id: number
  title: string
  body: string
  date: string
}

export interface WarehouseItem {
  id: number
  name: string
  colorCode: string
  qty: number
}

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit'

export interface AttendanceLog {
  id: number
  date: string
  status: AttendanceStatus
}

export interface PayrollSummary {
  period: string
  payoutDate: string
  bank: string | null
  accountNumber: string | null
  baseSalary: number
  bonus: number
  cashbon: number
  attendanceDeduction: number
  sakitDays: number
  izinDays: number
}

export type SlipStatus = 'submitted' | 'acc' | 'rejected' | 'flushed'

export interface PaymentSlip {
  id: number
  storageKey: string
  userId: number
  status: SlipStatus
}

export type LedgerType = 'Pemasukan' | 'Pengeluaran'

export interface LedgerEntry {
  id: number
  name: string
  type: LedgerType
  amount: number
}

export interface DocumentFile {
  id: number
  name: string
  size: number
  uploadedAt: string
}

export type UserRole = 'Admin' | 'Karyawan'

export interface RoleUser {
  id: number
  username: string
  email: string
  role: UserRole
  baseSalary: number
  rfid: string
  initials: string
}

export interface ModularApp {
  id: number
  name: string
  route: string
  targetUrl: string
}

export interface Profile {
  email: string
  address: string
  bank: string
  accountNumber: string
}

export interface SessionUser {
  id: number
  username: string
  name: string
  role: string
  email: string
  initials: string
}

export const currentUser: SessionUser = {
  id: 1,
  username: 'admin',
  name: 'Admin',
  role: 'Admin',
  email: 'admin@workflow.local',
  initials: 'AD',
}

export const dashboardStats = {
  totalTasks: 1,
  activeEmployees: 1,
  announcements: 0,
  warehouseItems: 0,
}

export const tasks: Task[] = [
  {
    id: 1,
    name: 'pembuatan baju phd',
    consumer: 'aking',
    entryDate: '2026-12-14',
    status: 'Pending',
  },
]

export const announcements: Announcement[] = []

export const warehouseItems: WarehouseItem[] = []

export const attendanceLogs: AttendanceLog[] = [
  { id: 3, date: '2026-12-16', status: 'Izin' },
  { id: 2, date: '2026-12-14', status: 'Hadir' },
  { id: 1, date: '2026-12-13', status: 'Hadir' },
]

export const payrollSummary: PayrollSummary = {
  period: '2026-12',
  payoutDate: '2026-12-31',
  bank: null,
  accountNumber: null,
  baseSalary: 0,
  bonus: 0,
  cashbon: 0,
  attendanceDeduction: 0,
  sakitDays: 0,
  izinDays: 1,
}

export const paymentSlips: PaymentSlip[] = [
  { id: 2, storageKey: 'payroll/submitted/2026-12/1.pdf', userId: 1, status: 'submitted' },
  { id: 1, storageKey: 'payroll/acc/2026-12/1.pdf', userId: 1, status: 'acc' },
]

export const ledgerEntries: LedgerEntry[] = []

export const financialOpeningBalance = 0

export const manpowerSummary = {
  total: 1,
  present: 0,
  sickOrLeave: 0,
  notCheckedIn: 1,
}

export const documentFiles: DocumentFile[] = []

export const roleUsers: RoleUser[] = [
  {
    id: 1,
    username: 'admin',
    email: 'admin@workflow.local',
    role: 'Admin',
    baseSalary: 0,
    rfid: '',
    initials: 'AD',
  },
]

export const modularApps: ModularApp[] = []

export const profileSeed: Profile = {
  email: 'admin@workflow.local',
  address: '',
  bank: '',
  accountNumber: '',
}

export const bankOptions = ['BCA', 'Mandiri', 'BNI', 'BRI', 'SeaBank', 'DANA', 'OVO', 'GoPay'] as const

export interface DashboardData {
  stats: typeof dashboardStats
  tasks: Task[]
  announcements: Announcement[]
}

// Stands in for the future API call: async on purpose so every screen can
// exercise its loading, empty, and error states from day one.
export function fetchDashboard(): Promise<DashboardData> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve({ stats: dashboardStats, tasks, announcements })
    }, 450)
  })
}
