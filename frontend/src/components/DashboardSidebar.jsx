import { useEffect, useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import { Phone, BarChart3, Settings, LogOut, ChevronsUpDown, User, CreditCard } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import Logo from "@/components/Logo"
import { getMe, logout } from "@/lib/auth"

const navItems = [
  { label: "Звонки", icon: Phone, to: "/dashboard" },
  { label: "Аналитика", icon: BarChart3, to: "/analytics" },
  { label: "Настройки", icon: Settings, to: "/settings" },
]

function isNavItemActive(to, location) {
  if (!to) return false

  if (to === "/dashboard") {
    return (
      location.pathname === "/dashboard" ||
      location.pathname.startsWith("/clients/") ||
      location.pathname.startsWith("/calls/")
    )
  }

  return location.pathname === to
}

function getInitials(name) {
  if (!name) return "?"
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

export default function DashboardSidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const [user, setUser] = useState(null)

  useEffect(() => {
    let cancelled = false
    getMe()
      .then((data) => {
        if (!cancelled) setUser(data)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  async function handleLogout() {
    await logout()
    navigate("/login")
  }

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r bg-card">
      <div className="px-6 py-5">
        <Logo className="h-13" />
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3">
        {navItems.map(({ label, icon: Icon, to }) => {
          const active = isNavItemActive(to, location)
          const className = cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            active
              ? "bg-indigo-50 text-indigo-600"
              : "text-slate-500 hover:bg-accent hover:text-accent-foreground"
          )

          return (
            <Link key={label} to={to} className={className}>
              <Icon className="size-4" />
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="border-t px-3 py-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-md p-1.5 text-left transition-colors hover:bg-accent"
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
                {getInitials(user?.name)}
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{user?.name ?? "..."}</span>
                <span className="truncate text-xs text-muted-foreground">{user?.email ?? ""}</span>
              </div>
              <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-64">
            <DropdownMenuItem onSelect={() => navigate("/profile")}>
              <User className="size-4" />
              Профиль
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/settings?tab=billing")}>
              <CreditCard className="size-4" />
              Подписка и оплата
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={handleLogout}>
              <LogOut className="size-4" />
              Выйти
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  )
}
