import { useState } from "react"
import { Link, useLocation, useNavigate } from "react-router-dom"
import {
  Phone,
  BarChart3,
  Settings,
  Plug,
  LogOut,
  ChevronsUpDown,
  Check,
  UserPlus,
  User,
  Users,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"

const navItems = [
  { label: "Звонки", icon: Phone, to: "/dashboard" },
  { label: "Аналитика", icon: BarChart3, to: "/analytics" },
  { label: "Настройки", icon: Settings, to: "/settings" },
  { label: "Команда", icon: Users, to: "/settings?tab=team" },
  { label: "Подключение CRM", icon: Plug, to: "/crm-setup" },
]

const mockAccounts = [
  { id: 1, name: "Айгерим Мукашева", email: "aigerim@company.kz" },
  { id: 2, name: "Данияр Ахметов", email: "daniyar@company.kz" },
  { id: 3, name: "Сымбат Жумабекова", email: "symbat@company.kz" },
]

function isNavItemActive(to, location) {
  if (!to) return false

  const [toPath, toQuery] = to.split("?")

  if (toPath === "/dashboard") {
    return (
      location.pathname === "/dashboard" ||
      location.pathname.startsWith("/clients/") ||
      location.pathname.startsWith("/calls/")
    )
  }

  if (toPath === "/settings") {
    if (location.pathname !== "/settings") return false
    const currentTab = new URLSearchParams(location.search).get("tab") || "general"
    const targetTab = toQuery ? new URLSearchParams(toQuery).get("tab") : "general"
    return currentTab === (targetTab || "general")
  }

  return location.pathname === toPath
}

function getInitials(name) {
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

  const [activeAccountId, setActiveAccountId] = useState(mockAccounts[0].id)
  const [addAccountOpen, setAddAccountOpen] = useState(false)
  const [loginEmail, setLoginEmail] = useState("")
  const [loginPassword, setLoginPassword] = useState("")

  const activeAccount = mockAccounts.find((account) => account.id === activeAccountId)

  function handleAddAccountSubmit(event) {
    event.preventDefault()
    setAddAccountOpen(false)
    setLoginEmail("")
    setLoginPassword("")
  }

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r bg-card">
      <div className="px-6 py-5">
        <span className="text-xl font-semibold tracking-tight">ScribeAI</span>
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

      <div className="border-t px-3 py-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-md p-1.5 text-left transition-colors hover:bg-accent"
            >
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
                {getInitials(activeAccount.name)}
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{activeAccount.name}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {activeAccount.email}
                </span>
              </div>
              <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-64">
            <DropdownMenuLabel>Аккаунты</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {mockAccounts.map((account) => (
              <DropdownMenuItem
                key={account.id}
                onSelect={() => setActiveAccountId(account.id)}
              >
                <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-medium text-secondary-foreground">
                  {getInitials(account.name)}
                </div>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm">{account.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{account.email}</span>
                </div>
                {account.id === activeAccountId && (
                  <Check className="ml-auto size-4 shrink-0 text-indigo-600" />
                )}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate("/profile")}>
              <User className="size-4" />
              Профиль
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setAddAccountOpen(true)}>
              <UserPlus className="size-4" />
              Добавить аккаунт
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => navigate("/")}>
              <LogOut className="size-4" />
              Выйти
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={addAccountOpen} onOpenChange={setAddAccountOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Добавить аккаунт</DialogTitle>
            <DialogDescription>Войдите в другой аккаунт ScribeAI.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddAccountSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="account-email">Email</Label>
              <Input
                id="account-email"
                type="email"
                placeholder="you@company.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="account-password">Пароль</Label>
              <Input
                id="account-password"
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full">
              Войти
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </aside>
  )
}
