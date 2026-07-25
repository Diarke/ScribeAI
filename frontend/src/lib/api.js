import { toast } from "sonner"

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000"

const TOKEN_KEY = "scribeai_access_token"
const REFRESH_KEY = "scribeai_refresh_token"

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

async function request(path, { method = "GET", body, isFormData = false, signal } = {}) {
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
    toast.error("Не удалось связаться с сервером. Проверьте подключение к интернету.")
    throw new Error("network_error")
  }

  if (response.status === 401) {
    clearSession()
    if (!window.location.pathname.startsWith("/login")) {
      window.location.href = "/login"
    }
    throw new Error("unauthorized")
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

  if (!response.ok) {
    const message =
      typeof data?.detail === "string"
        ? data.detail
        : data?.error || "Что-то пошло не так. Попробуйте ещё раз."
    toast.error(message)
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
