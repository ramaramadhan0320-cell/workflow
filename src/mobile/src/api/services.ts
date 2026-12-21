import { apiRequest, apiUpload } from './client'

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

export interface ApiRoleUser extends ApiUser {
  gaji_total?: number | string | null
  rfid_id?: string | null
  alamat?: string | null
  bank_tujuan?: string | null
  nomor_rekening?: string | null
}

export interface ApiPaymentSlip {
  id: number
  user_id: number
  filename: string
  storage_key: string | null
  status: string | null
  period_month?: number | null
  period_year?: number | null
  sent_at?: string | null
  created_at?: string | null
}

export interface ApiReport {
  id: number
  nama_transaksi: string
  harga?: number | string | null
  harga_masuk?: number | string | null
  tipe_transaksi?: string | null
  tanggal_transaksi?: string | null
}

export interface ApiReportSummary {
  date: string
  modal_awal: number
  total_masuk: number
  total_keluar: number
  balance: number
  manpower: {
    total: number
    present: number
    sick_or_leave: number
    not_checked_in: number
  }
  reports: ApiReport[]
}

export interface ApiModule {
  id: number
  name: string
  slug: string
  url: string
}

export interface ApiPayrollSummary {
  period: string
  payout_date: string
  bank: string | null
  account_number: string | null
  base_salary: number
  bonus: number
  cashbon: number
  attendance_deduction: number
  net: number
  sakit_days: number
  izin_days: number
}

export interface ApiIotDevice {
  device_id: string
  name: string
  adapter: string
  mode: 'push' | 'control'
  emits: string[]
  actions: { command: string; label: string }[]
}

export interface ApiIotDevicesResponse {
  status: number
  online: boolean
  devices: ApiIotDevice[]
  error?: string
}

export const api = {
  login: (username: string, password: string) =>
    apiRequest<ApiLoginResponse>('/api-android/auth/login', {
      method: 'POST',
      token: null,
      body: { username, password },
    }),

  profile: () => apiRequest<ApiEnvelope<ApiRoleUser>>('/api-android/auth/profile'),
  updateProfile: (data: {
    email?: string
    alamat?: string
    bank_tujuan?: string
    nomor_rekening?: string
  }) =>
    apiRequest<ApiEnvelope<ApiRoleUser>>('/api-android/auth/profile/update', {
      method: 'POST',
      body: data,
    }),
  resetPassword: (currentPassword: string, newPassword: string) =>
    apiRequest<{ status: number; message?: string }>('/api-android/auth/profile/reset-password', {
      method: 'POST',
      body: { current_password: currentPassword, new_password: newPassword },
    }),

  dashboardSummary: () => apiRequest<ApiEnvelope<ApiDashboardSummary>>('/api-android/dashboard/summary'),

  announcements: () => apiRequest<ApiEnvelope<ApiAnnouncement[]>>('/api-android/announcement/list'),
  createAnnouncement: (title: string, content: string) =>
    apiRequest<ApiEnvelope<ApiAnnouncement>>('/api-android/announcement/store', {
      method: 'POST',
      body: { title, content },
    }),

  attendance: () => apiRequest<ApiEnvelope<ApiAttendance[]>>('/api-android/absensi/list'),
  submitAttendance: (status: string) =>
    apiRequest<ApiEnvelope<ApiAttendance>>('/api-android/absensi/absen', {
      method: 'POST',
      body: { status },
    }),

  bankFiles: () => apiRequest<ApiEnvelope<ApiBankFile[]>>('/api-android/bank-file/list'),
  uploadBankFile: (formData: FormData) =>
    apiUpload<ApiEnvelope<{ id: number; filename: string; storage_key: string }>>(
      '/api-android/bank-file/upload',
      formData,
    ),
  deleteBankFile: (id: number) =>
    apiRequest<{ status: number; message?: string }>(`/api-android/bank-file/delete/${id}`, {
      method: 'POST',
    }),

  tasks: () => apiRequest<ApiEnvelope<ApiTask[]>>('/api-android/task/list'),  createTask: (taskName: string, consumer: string) =>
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
  storePayment: (data: { task_id: number; amount: number; payment_method: string; status: string }) =>
    apiRequest<{ status: number; message?: string }>('/payment/store', {
      method: 'POST',
      body: data,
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

  roleUsers: () => apiRequest<ApiEnvelope<ApiRoleUser[]>>('/api-android/roles/list'),
  createRoleUser: (data: {
    username: string
    password: string
    role: string
    gaji_total: number
    rfid_id?: string
  }) =>
    apiRequest<ApiEnvelope<ApiRoleUser>>('/api-android/roles/store', {
      method: 'POST',
      body: data,
    }),
  updateRoleUser: (id: number, data: { role?: string; gaji_total?: number; rfid_id?: string }) =>
    apiRequest<ApiEnvelope<ApiRoleUser>>('/api-android/roles/update', {
      method: 'POST',
      body: { id, ...data },
    }),
  deleteRoleUser: (id: number) =>
    apiRequest<{ status: number; message?: string }>(`/api-android/roles/delete/${id}`, {
      method: 'DELETE',
    }),

  paymentSlips: () => apiRequest<ApiEnvelope<ApiPaymentSlip[]>>('/api-android/payment-management/list'),
  accSlip: (id: number) =>
    apiRequest<ApiEnvelope<ApiPaymentSlip>>('/api-android/payment-management/acc', {
      method: 'POST',
      body: { id },
    }),
  flushSlip: (id: number) =>
    apiRequest<ApiEnvelope<ApiPaymentSlip>>('/api-android/payment-management/flush', {
      method: 'POST',
      body: { id },
    }),

  reportSummary: () => apiRequest<ApiEnvelope<ApiReportSummary>>('/api-android/report/summary'),
  addTransaction: (data: {
    nama_transaksi: string
    harga: number
    harga_masuk: number
    tipe_transaksi: string
  }) =>
    apiRequest<ApiEnvelope<ApiReport>>('/api-android/report/add-transaction', {
      method: 'POST',
      body: data,
    }),
  deleteTransaction: (id: number) =>
    apiRequest<{ status: number; message?: string }>(`/api-android/report/delete-transaction/${id}`, {
      method: 'POST',
    }),

  modules: () => apiRequest<ApiEnvelope<ApiModule[]>>('/api-android/modules'),
  createModule: (name: string, url: string) =>
    apiRequest<ApiEnvelope<ApiModule>>('/api-android/modules', {
      method: 'POST',
      body: { name, url },
    }),
  deleteModule: (id: number) =>
    apiRequest<{ status: number; message?: string }>(`/api-android/modules/${id}`, {
      method: 'DELETE',
    }),

  payrollSummary: () => apiRequest<ApiEnvelope<ApiPayrollSummary>>('/api-android/payroll/summary'),
  sendPayrollSlip: () =>
    apiRequest<{ status: number; message?: string }>('/api-android/payment/send-slip', {
      method: 'POST',
    }),

  iotDevices: () => apiRequest<ApiIotDevicesResponse>('/api-android/iot/devices'),
  sendIotCommand: (deviceId: string, command: string) =>
    apiRequest<{ status: number; message?: string }>('/api-android/iot/command', {
      method: 'POST',
      body: { device_id: deviceId, command },
    }),
}
