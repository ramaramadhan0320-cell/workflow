import { apiRequest } from './client'

export interface ApiEnvelope<T> {
  status: number
  message?: string
  data: T
}

export interface ApiUser {
  id: number
  username: string
  role: string
  email?: string | null
}

export interface ApiLoginResponse {
  status: number
  message?: string
  token: string
  refresh_token: string
  user: ApiUser
}

export interface ApiTask {
  id: number
  task_name: string
  consumer: string | null
  status: string
  date_entry: string
  note?: string | null
}

export interface ApiWarehouseItem {
  id: number
  item_name: string
  color_code: string
  qty: number
}

export interface ApiDashboardSummary {
  total_tasks: number
  pending_tasks: number
  total_users: number
  today_attendance: number
  pending_announcements: number
}

export interface ApiAnnouncement {
  id: number
  title?: string
  body?: string
  content?: string
  date_entry?: string
  created_at?: string
}

export interface ApiAttendance {
  id: number
  tanggal: string
  status: string
}

export interface ApiBankFile {
  id: number
  original_name: string
  storage_key: string
  mime_type: string
  file_size: number
  created_at: string
}

export const api = {
  login: (username: string, password: string) =>
    apiRequest<ApiLoginResponse>('/api-android/auth/login', {
      method: 'POST',
      token: null,
      body: { username, password },
    }),

  dashboardSummary: () => apiRequest<ApiEnvelope<ApiDashboardSummary>>('/api-android/dashboard/summary'),

  announcements: () => apiRequest<ApiEnvelope<ApiAnnouncement[]>>('/api-android/announcement/list'),

  attendance: () => apiRequest<ApiEnvelope<ApiAttendance[]>>('/api-android/absensi/list'),
  submitAttendance: (status: string) =>
    apiRequest<ApiEnvelope<ApiAttendance>>('/api-android/absensi/submit', {
      method: 'POST',
      body: { status },
    }),

  bankFiles: () => apiRequest<ApiEnvelope<ApiBankFile[]>>('/api-android/bank-file/list'),

  tasks: () => apiRequest<ApiEnvelope<ApiTask[]>>('/api-android/task/list'),
  createTask: (taskName: string, consumer: string) =>
    apiRequest<ApiEnvelope<ApiTask>>('/api-android/task/store', {
      method: 'POST',
      body: { task_name: taskName, consumer: consumer || undefined },
    }),
  updateTaskStatus: (id: number, status: string) =>
    apiRequest<ApiEnvelope<ApiTask>>('/api-android/task/update-status', {
      method: 'POST',
      body: { id, status },
    }),
  deleteTask: (id: number) =>
    apiRequest<{ status: number; message?: string }>(`/api-android/task/delete/${id}`, {
      method: 'DELETE',
    }),

  warehouseItems: () => apiRequest<ApiEnvelope<ApiWarehouseItem[]>>('/api/v2/warehouse/items'),
  createWarehouseItem: (itemName: string, colorCode: string, qty: number) =>
    apiRequest<ApiEnvelope<ApiWarehouseItem>>('/api/v2/warehouse/items', {
      method: 'POST',
      body: { item_name: itemName, color_code: colorCode, qty },
    }),
  adjustWarehouseItem: (id: number, delta: number) =>
    apiRequest<ApiEnvelope<ApiWarehouseItem>>(`/api/v2/warehouse/items/${id}/adjust`, {
      method: 'POST',
      body: { delta },
    }),
  resetPassword: (currentPassword: string, newPassword: string) =>
    apiRequest<{ status: number; message?: string }>('/api-android/auth/profile/reset-password', {
      method: 'POST',
      body: { current_password: currentPassword, new_password: newPassword },
    }),
}
