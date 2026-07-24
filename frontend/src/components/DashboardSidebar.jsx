import { Link, useLocation, useNavigate } from "react-router-dom"
import { Phone, BarChart3, Settings, Plug, LogOut } from "lucide-react"
import { cn } from "@/lib/utils"

const navItems = [
  { label: "Звонки", icon: Phone, to: "/dashboard" },
  { label: "Аналитика", icon: BarChart3 },
  { label: "Настройки", icon: Settings },
  { label: "Подключение CRM", icon: Plug, to: "/crm-setup" },
]

function isNavItemActive(to, pathname) {
  if (!to) return false
  if (to === "/dashboard") {
    return (
      pathname === "/dashboard" ||
      pathname.startsWith("/clients/") ||
      pathname.startsWith("/calls/")
    )
  }
  return pathname === to
}

export default function DashboardSidebar() {
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r bg-card">
      <div className="px-6 py-5">
        <span className="text-xl font-semibold tracking-tight">ScribeAI</span>
      </div>

      <nav className="flex flex-1 flex-col gap-1 px-3">
        {navItems.map(({ label, icon: Icon, to }) => {
          const active = isNavItemActive(to, location.pathname)
          const className = cn(
            "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
            active
              ? "bg-indigo-50 text-indigo-600"
              : "text-slate-500 hover:bg-accent hover:text-accent-foreground"
          )

          if (!to) {
            return (
              <span key={label} className={cn(className, "cursor-default")}>
                <Icon className="size-4" />
                {label}
              </span>
            )
          }

          return (
            <Link key={label} to={to} className={className}>
              <Icon className="size-4" />
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="flex items-center gap-3 border-t px-4 py-4">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
          АМ
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-medium">Айгерим Мукашева</span>
          <span className="truncate text-xs text-muted-foreground">aigerim@company.kz</span>
        </div>
        <button
          type="button"
          onClick={() => navigate("/")}
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          aria-label="Выйти"
          title="Выйти"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </aside>
  )
}
