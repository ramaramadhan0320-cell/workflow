import { Platform } from 'react-native'

// Set EXPO_PUBLIC_API_URL (e.g. http://192.168.1.10:3000) to reach the backend
// from a phone. The fallbacks only work on the machine running the server.
const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim()
export const API_BASE_URL = (
  envUrl ||
  (Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000')
).replace(/\/$/, '')

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let accessToken: string | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  // Pass null for public endpoints (login) or a token for one-off calls.
  token?: string | null
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body } = options
  const token = options.token !== undefined ? options.token : accessToken

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Tidak bisa terhubung ke server. Periksa koneksi dan alamat API.', 0)
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(payload?.message ?? `Permintaan gagal (${response.status})`, response.status)
  }
  return payload as T
}

// Multipart uploads (bank files) need the platform to set the boundary, so no
// Content-Type header is passed here.
export async function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: formData,
    })
  } catch {
    throw new ApiError('Tidak bisa terhubung ke server. Periksa koneksi dan alamat API.', 0)
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(payload?.message ?? `Permintaan gagal (${response.status})`, response.status)
  }
  return payload as T
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Terjadi kesalahan.'
}
