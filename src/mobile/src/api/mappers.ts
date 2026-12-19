import type { Announcement, AttendanceLog, AttendanceStatus, DocumentFile, Task, TaskStatus, WarehouseItem } from '../data/mock'
import type { ApiAnnouncement, ApiAttendance, ApiBankFile, ApiTask, ApiWarehouseItem } from './services'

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
