import { Platform } from 'react-native'
import { clearTokens, saveTokens } from '../auth/token-store'

// Set EXPO_PUBLIC_API_URL (e.g. http://192.168.1.10:3000) to reach the backend
// from a phone. The fallbacks only work on the machine running the server.
const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim()
export const API_BASE_URL = (
  envUrl ||
  (Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000')
).replace(/\/$/, '')

const REQUEST_TIMEOUT_MS = 15000

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let accessToken: string | null = null
let refreshToken: string | null = null
let onSessionExpired: (() => void) | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function setTokens(tokens: { access: string | null; refresh?: string | null }) {
  accessToken = tokens.access
  if (tokens.refresh !== undefined) refreshToken = tokens.refresh
}

export function resetTokens() {
  accessToken = null
  refreshToken = null
}

export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler
}

async function fetchWithTimeout(input: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    return await fetch(input, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

async function refreshAccessToken(): Promise<boolean> {
  if (!refreshToken) return false
  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/api-android/auth/refresh`, {
      method: 'POST',
      headers: { Accept: 'application/json', Authorization: `Bearer ${refreshToken}` },
    })
    if (!response.ok) return false
    const payload = await response.json().catch(() => null)
    if (!payload?.token) return false
    accessToken = payload.token
    refreshToken = payload.refresh_token ?? refreshToken
    await saveTokens({ access: accessToken, refresh: refreshToken })
    return true
  } catch {
    return false
  }
}

async function handleUnauthorized(): Promise<boolean> {
  if (await refreshAccessToken()) return true
  resetTokens()
  await clearTokens()
  onSessionExpired?.()
  return false
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  // Pass null for public endpoints (login) or a token for one-off calls.
  token?: string | null
}

async function send(path: string, options: RequestOptions, retry: boolean): Promise<Response> {
  const { method = 'GET', body } = options
  const token = options.token !== undefined ? options.token : accessToken

  let response: Response
  try {
    response = await fetchWithTimeout(`${API_BASE_URL}${path}`, {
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

  if (response.status === 401 && retry && options.token === undefined && refreshToken) {
    if (await handleUnauthorized()) return send(path, options, false)
  }
  return response
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await send(path, options, true)
  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    throw new ApiError(payload?.message ?? `Permintaan gagal (${response.status})`, response.status)
  }
  return payload as T
}

// Multipart uploads (bank files) need the platform to set the boundary, so no
// Content-Type header is passed here.
export async function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  const doUpload = () =>
    fetchWithTimeout(`${API_BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: formData,
    })

  let response: Response
  try {
    response = await doUpload()
  } catch {
    throw new ApiError('Tidak bisa terhubung ke server. Periksa koneksi dan alamat API.', 0)
  }

  if (response.status === 401 && refreshToken && (await handleUnauthorized())) {
    try {
      response = await doUpload()
    } catch {
      throw new ApiError('Tidak bisa terhubung ke server. Periksa koneksi dan alamat API.', 0)
    }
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
