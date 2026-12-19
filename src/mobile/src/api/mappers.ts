import type {
  Announcement,
  AttendanceLog,
  AttendanceStatus,
  DocumentFile,
  LedgerEntry,
  LedgerType,
  ModularApp,
  PaymentSlip,
  PayrollSummary,
  Profile,
  RoleUser,
  SlipStatus,
  Task,
  TaskStatus,
  WarehouseItem,
} from '../data/mock'
import type {
  ApiAnnouncement,
  ApiAttendance,
  ApiBankFile,
  ApiModule,
  ApiPayrollSummary,
  ApiPaymentSlip,
  ApiReport,
  ApiRoleUser,
  ApiTask,
  ApiWarehouseItem,
} from './services'

const statusFromApi: Record<string, TaskStatus> = {
  pending: 'Pending',
  payment_pending: 'Payment Pending',
  proses: 'Proses',
  finishing: 'Finishing',
  done: 'Done',
}

export function taskStatusFromApi(value: string): TaskStatus {
  return statusFromApi[value.trim().toLowerCase().replace(/\s+/g, '_')] ?? 'Pending'
}

export function taskStatusToApi(status: TaskStatus): string {
  return status.toLowerCase().replace(/\s+/g, '_')
}

export function mapTask(task: ApiTask): Task {
  return {
    id: task.id,
    name: task.task_name,
    consumer: task.consumer ?? '-',
    entryDate: task.date_entry.slice(0, 10),
    status: taskStatusFromApi(task.status),
  }
}

export function mapWarehouseItem(item: ApiWarehouseItem): WarehouseItem {
  return { id: item.id, name: item.item_name, colorCode: item.color_code, qty: item.qty }
}

export function mapAnnouncement(item: ApiAnnouncement): Announcement {
  return {
    id: item.id,
    title: item.title ?? '-',
    body: item.body ?? item.content ?? '',
    date: (item.date_entry ?? item.created_at ?? '').slice(0, 10),
  }
}

const attendanceStatuses: AttendanceStatus[] = ['Hadir', 'Izin', 'Sakit']

export function mapAttendance(log: ApiAttendance): AttendanceLog {
  const label = log.status.charAt(0).toUpperCase() + log.status.slice(1).toLowerCase()
  return {
    id: log.id,
    date: log.tanggal.slice(0, 10),
    status: attendanceStatuses.includes(label as AttendanceStatus) ? (label as AttendanceStatus) : 'Hadir',
  }
}

export function mapBankFile(file: ApiBankFile): DocumentFile {
  return {
    id: file.id,
    name: file.original_name,
    size: file.file_size,
    uploadedAt: file.created_at.slice(0, 10),
  }
}

export function mapRoleUser(user: ApiRoleUser): RoleUser {
  const role = (user.role ?? '').toLowerCase()
  return {
    id: user.id,
    username: user.username,
    email: user.email ?? '',
    role: role === 'karyawan' ? 'Karyawan' : 'Admin',
    baseSalary: Number(user.gaji_total ?? 0),
    rfid: user.rfid_id ?? '',
    initials: user.username.slice(0, 2).toUpperCase(),
  }
}

const slipStatuses: SlipStatus[] = ['submitted', 'acc', 'rejected', 'flushed']

export function mapPaymentSlip(slip: ApiPaymentSlip): PaymentSlip {
  const status = (slip.status ?? 'submitted').toLowerCase()
  return {
    id: slip.id,
    storageKey: slip.storage_key ?? slip.filename,
    userId: slip.user_id,
    status: slipStatuses.includes(status as SlipStatus) ? (status as SlipStatus) : 'submitted',
  }
}

export function mapReport(report: ApiReport): LedgerEntry {
  const type: LedgerType = report.tipe_transaksi?.toLowerCase() === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'
  return {
    id: report.id,
    name: report.nama_transaksi,
    type,
    amount: Number(
      type === 'Pemasukan' ? report.harga_masuk ?? report.harga ?? 0 : report.harga ?? report.harga_masuk ?? 0,
    ),
  }
}

export function mapModule(mod: ApiModule): ModularApp {
  return { id: mod.id, name: mod.name, route: `/m/${mod.slug}`, targetUrl: mod.url }
}

export function mapPayroll(data: ApiPayrollSummary): PayrollSummary {
  return {
    period: data.period,
    payoutDate: data.payout_date,
    bank: data.bank,
    accountNumber: data.account_number,
    baseSalary: data.base_salary,
    bonus: data.bonus,
    cashbon: data.cashbon,
    attendanceDeduction: data.attendance_deduction,
    sakitDays: data.sakit_days,
    izinDays: data.izin_days,
  }
}

export function mapProfile(user: ApiRoleUser): Profile {
  return {
    email: user.email ?? '',
    address: user.alamat ?? '',
    bank: user.bank_tujuan ?? '',
    accountNumber: user.nomor_rekening ?? '',
  }
}
