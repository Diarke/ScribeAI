import { api, clearSession, setSession } from "@/lib/api"

export async function login(email, password) {
  const session = await api.post("/auth/login", { email, password })
  setSession(session)
  return session
}

export async function register({ email, password, name, company_name }) {
  const session = await api.post("/auth/register", { email, password, name, company_name })
  setSession(session)
  return session
}

export async function logout() {
  try {
    await api.post("/auth/logout")
  } finally {
    clearSession()
  }
}

export function getMe() {
  return api.get("/auth/me")
}
