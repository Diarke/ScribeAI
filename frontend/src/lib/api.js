import { toast } from "sonner"

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000"

const TOKEN_KEY = "scribeai_access_token"
const REFRESH_KEY = "scribeai_refresh_token"

const FALLBACK_MESSAGES = {
  network: "Не удалось подключиться к серверу. Проверьте интернет-соединение",
  401: "Сессия истекла, войдите снова",
  500: "Что-то пошло не так, попробуйте позже",
  default: "Что-то пошло не так, попробуйте позже",
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setSession({ access_token, refresh_token }) {
  localStorage.setItem(TOKEN_KEY, access_token)
  if (refresh_token) localStorage.setItem(REFRESH_KEY, refresh_token)
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_KEY)
}

export function isAuthenticated() {
  return Boolean(getToken())
}

function fallbackFor(status) {
  return FALLBACK_MESSAGES[status] || FALLBACK_MESSAGES.default
}

async function request(path, { method = "GET", body, isFormData = false, signal, silent = false } = {}) {
  const headers = {}
  const token = getToken()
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
