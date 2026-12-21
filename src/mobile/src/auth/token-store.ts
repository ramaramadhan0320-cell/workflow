import * as SecureStore from 'expo-secure-store'

const ACCESS_KEY = 'workflow.accessToken'
const REFRESH_KEY = 'workflow.refreshToken'

export type TokenPair = { access: string | null; refresh: string | null }

// SecureStore is unavailable on web; fall back to an in-memory session there.
export async function loadTokens(): Promise<TokenPair> {
  try {
    const [access, refresh] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_KEY),
      SecureStore.getItemAsync(REFRESH_KEY),
    ])
    return { access, refresh }
  } catch {
    return { access: null, refresh: null }
  }
}

export async function saveTokens(tokens: TokenPair): Promise<void> {
  try {
    if (tokens.access) await SecureStore.setItemAsync(ACCESS_KEY, tokens.access)
    if (tokens.refresh) await SecureStore.setItemAsync(REFRESH_KEY, tokens.refresh)
  } catch {
    // Storage unavailable (e.g. web): keep the in-memory session only.
  }
}

export async function clearTokens(): Promise<void> {
  try {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_KEY),
      SecureStore.deleteItemAsync(REFRESH_KEY),
    ])
  } catch {
    // Nothing persisted, nothing to clear.
  }
}
