import { useState } from "react"
import { useSearchParams } from "react-router-dom"
import { toast } from "sonner"
import { UserPlus, AlertTriangle, MoreHorizontal, UserCog, UserMinus, Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu"
import PageHeader from "@/components/PageHeader"
import CrmConnectionCards from "@/components/CrmConnectionCards"

const roleOptions = ["Администратор", "Менеджер", "Только просмотр"]

const initialTeamMembers = [
  { id: 1, name: "Айгерим Мукашева", email: "aigerim@company.kz", role: "Администратор", status: "active" },
  { id: 2, name: "Данияр Ахметов", email: "daniyar@company.kz", role: "Менеджер", status: "active" },
  { id: 3, name: "Сымбат Жумабекова", email: "symbat@company.kz", role: "Менеджер", status: "active" },
  { id: 4, name: "Ержан Ситников", email: "erzhan@company.kz", role: "Только просмотр", status: "active" },
]

function getInitials(name) {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

function RoleLabel({ role }) {
  if (role === "Администратор") {
    return <Badge className="bg-indigo-50 text-indigo-600 hover:bg-indigo-50">{role}</Badge>
  }
  if (role === "Только просмотр") {
    return <span className="text-sm text-slate-500">{role}</span>
  }
  return <span className="text-sm text-slate-600">{role}</span>
}

export default function Settings() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get("tab") || "general"

  const [language, setLanguage] = useState("ru")
  const [timezone, setTimezone] = useState("almaty")

  const [notifyCallDone, setNotifyCallDone] = useState(true)
  const [notifyEmailDigest, setNotifyEmailDigest] = useState(false)
  const [notifyBrowser, setNotifyBrowser] = useState(true)

  const [crmConnected, setCrmConnected] = useState({ amocrm: true })

  const [teamMembers, setTeamMembers] = useState(initialTeamMembers)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState("Менеджер")

  const [deleteOpen, setDeleteOpen] = useState(false)

  function handleTabChange(value) {
    setSearchParams(value === "general" ? {} : { tab: value })
  }

  function handleConnectCrm(id) {
    setCrmConnected((prev) => ({ ...prev, [id]: true }))
  }

  function handleInviteSubmit(event) {
    event.preventDefault()
    const email = inviteEmail.trim()
    if (!email) return

    setTeamMembers((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: email,
        email,
        role: inviteRole,
        status: "pending",
      },
    ])

    toast.success(`Приглашение отправлено на ${email}`)

    setInviteOpen(false)
    setInviteEmail("")
    setInviteRole("Менеджер")
  }

  function handleChangeRole(memberId, role) {
    setTeamMembers((prev) =>
      prev.map((member) => (member.id === memberId ? { ...member, role } : member))
    )
  }

  function handleRemoveMember(memberId) {
    setTeamMembers((prev) => prev.filter((member) => member.id !== memberId))
  }

  return (
    <>
      <PageHeader items={[{ label: "Настройки" }]} />

      <main className="mx-auto w-full max-w-3xl px-6 py-10">
        <h1 className="mb-6 text-2xl font-semibold tracking-tight">Настройки</h1>

        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList className="mb-6">
            <TabsTrigger value="general">Общие</TabsTrigger>
            <TabsTrigger value="notifications">Уведомления</TabsTrigger>
            <TabsTrigger value="crm">CRM</TabsTrigger>
            <TabsTrigger value="team">Команда</TabsTrigger>
            <TabsTrigger value="account">Аккаунт</TabsTrigger>
          </TabsList>

          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle>Общие настройки</CardTitle>
                <CardDescription>Язык интерфейса и часовой пояс.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <Label>Язык интерфейса</Label>
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger className="w-full sm:w-64">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ru">Русский</SelectItem>
                      <SelectItem value="kk">Қазақша</SelectItem>
                      <SelectItem value="en">English</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex flex-col gap-2">
                  <Label>Часовой пояс</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger className="w-full sm:w-64">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="almaty">(GMT+5) Алматы</SelectItem>
                      <SelectItem value="aqtobe">(GMT+5) Актобе</SelectItem>
                      <SelectItem value="moscow">(GMT+3) Москва</SelectItem>
                      <SelectItem value="utc">(GMT+0) UTC</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>Уведомления</CardTitle>
                <CardDescription>Настройте, о чём вам сообщать.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-1">
                <div className="flex items-center justify-between py-3">
                  <div className="pr-4">
                    <p className="text-sm font-medium">
                      Уведомлять о завершении обработки звонка
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Push-уведомление, когда транскрипт и анализ готовы.
                    </p>
                  </div>
                  <Switch checked={notifyCallDone} onCheckedChange={setNotifyCallDone} />
                </div>

                <div className="flex items-center justify-between border-t py-3">
                  <div className="pr-4">
                    <p className="text-sm font-medium">Email-дайджест</p>
                    <p className="text-sm text-muted-foreground">
                      Еженедельная сводка по звонкам и клиентам на почту.
                    </p>
                  </div>
                  <Switch checked={notifyEmailDigest} onCheckedChange={setNotifyEmailDigest} />
                </div>

                <div className="flex items-center justify-between border-t py-3">
                  <div className="pr-4">
                    <p className="text-sm font-medium">Уведомления в браузере</p>
                    <p className="text-sm text-muted-foreground">
                      Показывать всплывающие уведомления во время работы в браузере.
                    </p>
                  </div>
                  <Switch checked={notifyBrowser} onCheckedChange={setNotifyBrowser} />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="crm">
            <Card>
              <CardHeader>
                <CardTitle>Подключенные CRM</CardTitle>
                <CardDescription>
                  Управляйте интеграциями с amoCRM и Bitrix24.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CrmConnectionCards connected={crmConnected} onConnect={handleConnectCrm} />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="team">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Команда</CardTitle>
                    <CardDescription>Участники, у которых есть доступ к ScribeAI.</CardDescription>
                  </div>
                  <Button size="sm" onClick={() => setInviteOpen(true)}>
                    <UserPlus className="size-4" />
                    Пригласить участника
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-1">
                  {teamMembers.map((member) => {
                    const isPending = member.status === "pending"

                    return (
                      <div
                        key={member.id}
                        className="flex items-center gap-3 border-t py-3 first:border-t-0"
                      >
                        {isPending ? (
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            <Mail className="size-4" />
                          </div>
                        ) : (
                          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
                            {getInitials(member.name)}
                          </div>
                        )}
                        <div className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-sm font-medium">{member.email}</span>
                          {!isPending && (
                            <span className="truncate text-xs text-muted-foreground">
                              {member.name}
                            </span>
                          )}
                        </div>
                        {isPending ? (
                          <Badge variant="warning">Ожидает подтверждения</Badge>
                        ) : (
                          <RoleLabel role={member.role} />
                        )}
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="shrink-0"
                              aria-label="Действия с участником"
                            >
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuSub>
                              <DropdownMenuSubTrigger>
                                <UserCog className="size-4" />
                                Изменить роль
                              </DropdownMenuSubTrigger>
                              <DropdownMenuSubContent>
                                <DropdownMenuRadioGroup
                                  value={member.role}
                                  onValueChange={(role) => handleChangeRole(member.id, role)}
                                >
                                  {roleOptions.map((role) => (
                                    <DropdownMenuRadioItem key={role} value={role}>
                                      {role}
                                    </DropdownMenuRadioItem>
                                  ))}
                                </DropdownMenuRadioGroup>
                              </DropdownMenuSubContent>
                            </DropdownMenuSub>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() => handleRemoveMember(member.id)}
                            >
                              <UserMinus className="size-4" />
                              Удалить из команды
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="account">
            <Card>
              <CardHeader>
                <CardTitle>Удаление аккаунта</CardTitle>
                <CardDescription>
                  Это действие необратимо. Все звонки, клиенты и заметки будут удалены безвозвратно.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
                  Удалить аккаунт
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Пригласить участника</DialogTitle>
            <DialogDescription>
              Отправим приглашение присоединиться к команде ScribeAI.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleInviteSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="invite-email">Email приглашаемого</Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="colleague@company.kz"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Роль</Label>
              <Select value={inviteRole} onValueChange={setInviteRole}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {roleOptions.map((role) => (
                    <SelectItem key={role} value={role}>
                      {role}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full">
              Отправить приглашение
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-rose-50">
              <AlertTriangle className="size-6 text-rose-600" />
            </div>
            <DialogTitle className="text-center">Удалить аккаунт?</DialogTitle>
            <DialogDescription className="text-center">
              Это действие необратимо. Все данные ScribeAI, связанные с вашим аккаунтом, будут удалены навсегда.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-center">
            <DialogClose asChild>
              <Button variant="outline">Отмена</Button>
            </DialogClose>
            <Button variant="destructive" onClick={() => setDeleteOpen(false)}>
              Да, удалить аккаунт
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
