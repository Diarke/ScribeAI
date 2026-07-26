import { createContext, useCallback, useContext, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { api, clearSession, getToken, setSession } from "@/lib/api"

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [token, setToken] = useState(() => getToken())
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(() => Boolean(getToken()))
  const [invites, setInvites] = useState([])

  const refetchInvites = useCallback(async () => {
    try {
      const data = await api.get("/team/my-invites", { silent: true })
      setInvites(data)
    } catch {
      // silent — the invite bell/banner just won't show anything
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    if (!token) {
      setIsLoading(false)
      return
    }

    api
      .get("/auth/me")
      .then((data) => {
        if (cancelled) return
        setUser(data)
        return refetchInvites()
      })
      .catch(() => {
        // api client already clears the session + redirects on 401
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [token, refetchInvites])

  const login = useCallback(async (email, password, { silent, remember = true } = {}) => {
    const session = await api.post("/auth/login", { email, password }, { silent })
    setSession(session, { remember })
    setToken(session.access_token)
    const me = await api.get("/auth/me")
    setUser(me)
    return me
  }, [])

  const register = useCallback(async ({ email, password, name, company_name }, { silent } = {}) => {
    const session = await api.post(
      "/auth/register",
      { email, password, name, company_name },
      { silent }
    )
    setSession(session, { remember: true })
    setToken(session.access_token)
    const me = await api.get("/auth/me")
    setUser(me)
    return me
  }, [])

  const acceptInvite = useCallback(
    async (inviteId) => {
      const result = await api.post(`/team/invite/${inviteId}/accept`)
      setInvites((prev) => prev.filter((invite) => invite.id !== inviteId))
      const me = await api.get("/auth/me")
      setUser(me)
      return result
    },
    []
  )

  const declineInvite = useCallback(async (inviteId) => {
    await api.post(`/team/invite/${inviteId}/decline`)
    setInvites((prev) => prev.filter((invite) => invite.id !== inviteId))
  }, [])

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout")
    } catch {
      // logout should succeed locally even if the network call fails
    } finally {
      clearSession()
      setToken(null)
      setUser(null)
      setInvites([])
      queryClient.clear()
      navigate("/")
    }
  }, [navigate, queryClient])

  const value = {
    user,
    token,
    isAuthenticated: Boolean(token),
    isLoading,
    login,
    register,
    logout,
    invites,
    refetchInvites,
    acceptInvite,
    declineInvite,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider")
  return ctx
}
