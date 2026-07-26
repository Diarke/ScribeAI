import { toast } from "sonner"

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000"

const TOKEN_KEY = "scribeai_access_token"
const REFRESH_KEY = "scribeai_refresh_token"
const REMEMBER_KEY = "scribeai_remember_me"

const FALLBACK_MESSAGES = {
  network: "Не удалось подключиться к серверу. Проверьте интернет-соединение",
  401: "Сессия истекла, войдите снова",
  500: "Что-то пошло не так, попробуйте позже",
  default: "Что-то пошло не так, попробуйте позже",
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY)
}

function getRefreshToken() {
  return localStorage.getItem(REFRESH_KEY) || sessionStorage.getItem(REFRESH_KEY)
}

export function setSession({ access_token, refresh_token }, { remember = true } = {}) {
  const storage = remember ? localStorage : sessionStorage
  const other = remember ? sessionStorage : localStorage

  other.removeItem(TOKEN_KEY)
  other.removeItem(REFRESH_KEY)

  storage.setItem(TOKEN_KEY, access_token)
  if (refresh_token) storage.setItem(REFRESH_KEY, refresh_token)
  localStorage.setItem(REMEMBER_KEY, remember ? "1" : "0")
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_KEY)
  localStorage.removeItem(REMEMBER_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(REFRESH_KEY)
}

export function isAuthenticated() {
  return Boolean(getToken())
}

function fallbackFor(status) {
  return FALLBACK_MESSAGES[status] || FALLBACK_MESSAGES.default
}

function decodeJwtExpiry(token) {
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")))
    return typeof payload.exp === "number" ? payload.exp * 1000 : null
  } catch {
    return null
  }
}

const REFRESH_MARGIN_MS = 60_000

let refreshPromise = null

async function refreshAccessToken() {
  const refreshToken = getRefreshToken()
  if (!refreshToken) return null

  if (!refreshPromise) {
    refreshPromise = fetch(`${BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
      .then(async (response) => {
        if (!response.ok) return null
        return response.json()
      })
      .then((session) => {
        if (!session) return null
        const remember = localStorage.getItem(REMEMBER_KEY) === "1"
        setSession(session, { remember })
        return session.access_token
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null
      })
  }

  return refreshPromise
}

async function ensureFreshToken() {
  const token = getToken()
  if (!token) return null

  const expiresAt = decodeJwtExpiry(token)
  if (expiresAt !== null && expiresAt - Date.now() < REFRESH_MARGIN_MS) {
    const refreshed = await refreshAccessToken()
    if (refreshed) return refreshed
  }
  return token
}

async function request(path, { method = "GET", body, isFormData = false, signal, silent = false } = {}) {
  const headers = {}
  const token = path === "/auth/refresh" ? null : await ensureFreshToken()
  if (token) headers["Authorization"] = `Bearer ${token}`
  if (!isFormData && body !== undefined) headers["Content-Type"] = "application/json"

  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
      signal,
    })
  } catch {
    const message = FALLBACK_MESSAGES.network
    if (!silent) toast.error(message)
    const error = new Error(message)
    error.isNetworkError = true
    throw error
  }

  if (response.status === 204) return null

  let data = null
  const text = await response.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (response.status === 401) {
    const message = typeof data?.detail === "string" ? data.detail : fallbackFor(401)
    clearSession()
    if (!window.location.pathname.startsWith("/login")) {
      if (!silent) toast.error(message)
      window.location.href = "/login"
    }
    const error = new Error(message)
    error.status = 401
    error.data = data
    throw error
  }

  if (!response.ok) {
    const message = typeof data?.detail === "string" ? data.detail : fallbackFor(response.status)
    if (!silent) toast.error(message)
    const error = new Error(message)
    error.status = response.status
    error.data = data
    throw error
  }

  return data
}

export const api = {
  get: (path, options) => request(path, { ...options, method: "GET" }),
  post: (path, body, options) => request(path, { ...options, method: "POST", body }),
  patch: (path, body, options) => request(path, { ...options, method: "PATCH", body }),
  delete: (path, options) => request(path, { ...options, method: "DELETE" }),
  postForm: (path, formData, options) =>
    request(path, { ...options, method: "POST", body: formData, isFormData: true }),
  patchForm: (path, formData, options) =>
    request(path, { ...options, method: "PATCH", body: formData, isFormData: true }),
}
