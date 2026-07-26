import { useEffect, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { UserPlus, MoreHorizontal, UserCog, UserMinus, Mail, Loader2, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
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
import { api } from "@/lib/api"

const roleOptions = [
  { value: "admin", label: "Администратор" },
  { value: "manager", label: "Менеджер" },
  { value: "viewer", label: "Только просмотр" },
]

const planOptions = [
  { value: "starter", label: "Starter", hoursLimit: 50, priceUsd: 49, priceTenge: 25000 },
  { value: "professional", label: "Professional", hoursLimit: 300, priceUsd: 149, priceTenge: 75000 },
]

function roleLabel(role) {
  return roleOptions.find((r) => r.value === role)?.label ?? role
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

function RoleLabel({ role }) {
  if (role === "admin") {
    return <Badge className="bg-indigo-50 text-indigo-600 hover:bg-indigo-50">{roleLabel(role)}</Badge>
  }
  if (role === "viewer") {
    return <span className="text-sm text-slate-500">{roleLabel(role)}</span>
  }
  return <span className="text-sm text-slate-600">{roleLabel(role)}</span>
}

export default function Settings() {
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get("tab") || "general"
  const queryClient = useQueryClient()

  const [language, setLanguage] = useState("ru")
  const [timezone, setTimezone] = useState("almaty")

  const [notifyCallDone, setNotifyCallDone] = useState(true)
  const [notifyEmailDigest, setNotifyEmailDigest] = useState(false)
  const [notifyBrowser, setNotifyBrowser] = useState(true)

  const [inviteOpen, setInviteOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteRole, setInviteRole] = useState("manager")

  const [planToConfirm, setPlanToConfirm] = useState(null)
  const [planChangeSuccess, setPlanChangeSuccess] = useState(null)

  const [enterpriseDialogOpen, setEnterpriseDialogOpen] = useState(false)
  const [enterpriseName, setEnterpriseName] = useState("")
  const [enterpriseEmail, setEnterpriseEmail] = useState("")
  const [enterpriseComment, setEnterpriseComment] = useState("")

  const subscriptionQuery = useQuery({
    queryKey: ["billing", "subscription"],
    queryFn: () => api.get("/billing/subscription"),
    staleTime: 30_000,
  })

  const paymentsQuery = useQuery({
    queryKey: ["billing", "payments"],
    queryFn: () => api.get("/billing/payments"),
    staleTime: 30_000,
  })

  const crmStatusQuery = useQuery({
    queryKey: ["crm", "status"],
    queryFn: () => api.get("/crm/status"),
    staleTime: 30_000,
  })

  const teamQuery = useQuery({
    queryKey: ["team"],
    queryFn: () => api.get("/team"),
    staleTime: 30_000,
  })

  const subscription = subscriptionQuery.data
  const payments = paymentsQuery.data ?? []
  const crmConnected = {}
  ;(crmStatusQuery.data?.connections ?? []).forEach((connection) => {
    crmConnected[connection.provider] = true
  })
  const teamMembers = teamQuery.data?.members ?? []
  const pendingInvites = teamQuery.data?.pending_invites ?? []
  const isBillingLoading = subscriptionQuery.isLoading || paymentsQuery.isLoading
  const isCrmLoading = crmStatusQuery.isLoading
  const isTeamLoading = teamQuery.isLoading

  useEffect(() => {
    const crmConnectedParam = searchParams.get("crm_connected")
    const crmErrorParam = searchParams.get("crm_error")
    if (!crmConnectedParam && !crmErrorParam) return

    if (crmConnectedParam === "amocrm") {
      toast.success("amoCRM успешно подключена")
      queryClient.invalidateQueries({ queryKey: ["crm", "status"] })
    } else if (crmErrorParam) {
      toast.error("Не удалось подключить amoCRM, попробуйте снова")
    }

    const next = new URLSearchParams(searchParams)
    next.delete("crm_connected")
    next.delete("crm_error")
    setSearchParams(next, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const inviteMutation = useMutation({
    mutationFn: ({ email, role }) => api.post("/team/invite", { email, role }),
    onSuccess: (invite, { email }) => {
      queryClient.setQueryData(["team"], (prev) =>
        prev ? { ...prev, pending_invites: [...prev.pending_invites, invite] } : prev
      )
      toast.success(`Приглашение отправлено на ${email}`)
      setInviteOpen(false)
      setInviteEmail("")
      setInviteRole("manager")
    },
  })

  const changeRoleMutation = useMutation({
    mutationFn: ({ memberId, role }) => api.patch(`/team/members/${memberId}/role`, { role }),
    onMutate: async ({ memberId, role }) => {
      queryClient.setQueryData(["team"], (prev) =>
        prev
          ? {
              ...prev,
              members: prev.members.map((m) => (m.id === memberId ? { ...m, role } : m)),
            }
          : prev
      )
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["team"] }),
  })

  const removeMemberMutation = useMutation({
    mutationFn: (memberId) => api.delete(`/team/members/${memberId}`),
    onMutate: async (memberId) => {
      queryClient.setQueryData(["team"], (prev) =>
        prev ? { ...prev, members: prev.members.filter((m) => m.id !== memberId) } : prev
      )
    },
    onError: () => queryClient.invalidateQueries({ queryKey: ["team"] }),
  })

  const cancelInviteMutation = useMutation({
    mutationFn: (inviteId) => api.delete(`/team/invite/${inviteId}`),
    onMutate: async (inviteId) => {
      queryClient.setQueryData(["team"], (prev) =>
        prev
          ? { ...prev, pending_invites: prev.pending_invites.filter((i) => i.id !== inviteId) }
          : prev
      )
    },
    onError: () => queryClient.invalidateQueries({ queryKey: ["team"] }),
  })

  const changePlanMutation = useMutation({
    mutationFn: (plan) =>
      api.post("/billing/change-plan", {
        plan: plan.value,
        billing_period: subscription?.billing_period ?? "monthly",
      }),
    onSuccess: (updated, plan) => {
      queryClient.setQueryData(["billing", "subscription"], updated)
      setPlanChangeSuccess(plan)
      setPlanToConfirm(null)
    },
  })

  const cancelSubscriptionMutation = useMutation({
    mutationFn: () => api.post("/billing/cancel"),
    onSuccess: (updated) => {
      queryClient.setQueryData(["billing", "subscription"], updated)
      toast.success("Подписка отменена")
    },
  })

  function handleTabChange(value) {
    setSearchParams(value === "general" ? {} : { tab: value })
  }

  function handleConnectCrm() {
    queryClient.invalidateQueries({ queryKey: ["crm", "status"] })
  }

  function handleInviteSubmit(event) {
    event.preventDefault()
    const email = inviteEmail.trim()
    if (!email) return
    inviteMutation.mutate({ email, role: inviteRole })
  }

  function handleChangeRole(memberId, role) {
    changeRoleMutation.mutate({ memberId, role })
  }

  function handleRemoveMember(memberId) {
    removeMemberMutation.mutate(memberId)
  }

  function handleCancelInvite(inviteId) {
    cancelInviteMutation.mutate(inviteId)
  }

  function handleConfirmChangePlan() {
    if (!planToConfirm) return
    changePlanMutation.mutate(planToConfirm)
  }

  function handleEnterpriseSubmit(event) {
    event.preventDefault()
    toast.success("Заявка отправлена, мы свяжемся с вами")
    setEnterpriseDialogOpen(false)
    setEnterpriseName("")
    setEnterpriseEmail("")
    setEnterpriseComment("")
  }

  function handleCancelSubscription() {
    cancelSubscriptionMutation.mutate()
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
            <TabsTrigger value="billing">Подписка</TabsTrigger>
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
                {isCrmLoading ? (
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Skeleton className="h-40 w-full" />
                    <Skeleton className="h-40 w-full" />
                  </div>
                ) : (
                  <CrmConnectionCards connected={crmConnected} onConnect={handleConnectCrm} />
                )}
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
                {isTeamLoading ? (
                  <div className="flex flex-col gap-2">
                    <Skeleton className="h-14 w-full" />
                    <Skeleton className="h-14 w-full" />
                  </div>
                ) : teamMembers.length === 0 && pendingInvites.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    В команде пока никого нет — пригласите первого участника
                  </p>
                ) : (
                  <div className="flex flex-col gap-1">
                    {teamMembers.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center gap-3 border-t py-3 first:border-t-0"
                      >
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
                          {getInitials(member.name)}
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-sm font-medium">{member.email}</span>
                          <span className="truncate text-xs text-muted-foreground">
                            {member.name}
                          </span>
                        </div>
                        <RoleLabel role={member.role} />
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
                                    <DropdownMenuRadioItem key={role.value} value={role.value}>
                                      {role.label}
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
                    ))}

                    {pendingInvites.map((invite) => (
                      <div
                        key={invite.id}
                        className="flex items-center gap-3 border-t py-3 first:border-t-0"
                      >
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                          <Mail className="size-4" />
                        </div>
                        <div className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-sm font-medium">{invite.email}</span>
                        </div>
                        <Badge variant="warning">Ожидает подтверждения</Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="shrink-0"
                          aria-label="Отменить приглашение"
                          onClick={() => handleCancelInvite(invite.id)}
                        >
                          <UserMinus className="size-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="billing">
            {isBillingLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <div className="flex flex-col gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Текущий тариф</CardTitle>
                    <CardDescription>
                      {subscription
                        ? `${planOptions.find((p) => p.value === subscription.plan)?.label ?? subscription.plan} · ${subscription.status === "active" ? "активна" : "отменена"}`
                        : "Подписка не найдена"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-4">
                    {subscription && (
                      <>
                        <p className="text-sm text-muted-foreground">
                          Использовано {subscription.hours_used.toFixed(1)} из{" "}
                          {subscription.hours_limit} часов аудио в этом периоде
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {planOptions.map((plan) => (
                            <Button
                              key={plan.value}
                              size="sm"
                              variant={subscription.plan === plan.value ? "default" : "outline"}
                              disabled={changePlanMutation.isPending || subscription.plan === plan.value}
                              onClick={() => setPlanToConfirm(plan)}
                            >
                              Перейти на {plan.label}
                            </Button>
                          ))}
                          <Button size="sm" variant="outline" onClick={() => setEnterpriseDialogOpen(true)}>
                            Enterprise: связаться с нами
                          </Button>
                        </div>
                        {subscription.status === "active" && (
                          <Button
                            variant="destructive"
                            size="sm"
                            className="w-fit"
                            disabled={cancelSubscriptionMutation.isPending}
                            onClick={handleCancelSubscription}
                          >
                            {cancelSubscriptionMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : "Отменить подписку"}
                          </Button>
                        )}
                      </>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>История платежей</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {payments.length === 0 ? (
                      <p className="py-4 text-center text-sm text-muted-foreground">
                        Платежей пока не было
                      </p>
                    ) : (
                      <div className="flex flex-col gap-1">
                        {payments.map((payment) => (
                          <div
                            key={payment.id}
                            className="flex items-center justify-between border-t py-3 first:border-t-0"
                          >
                            <span className="text-sm">
                              {payment.paid_at
                                ? new Date(payment.paid_at).toLocaleDateString("ru-RU")
                                : "—"}
                            </span>
                            <span className="text-sm font-medium">
                              ₸ {payment.amount.toLocaleString("ru-RU")}
                            </span>
                            <Badge variant={payment.status === "success" ? "success" : "destructive"}>
                              {payment.status === "success" ? "Оплачен" : payment.status}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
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
                    <SelectItem key={role.value} value={role.value}>
                      {role.label}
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

      <Dialog open={Boolean(planToConfirm)} onOpenChange={(open) => !open && setPlanToConfirm(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Подтвердите смену тарифа</DialogTitle>
            <DialogDescription>
              {planToConfirm &&
                `Вы переходите на тариф ${planToConfirm.label} — $${planToConfirm.priceUsd}/мес (~${planToConfirm.priceTenge.toLocaleString("ru-RU")} ₸). Новый лимит: ${planToConfirm.hoursLimit} часов аудио в месяц.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" disabled={changePlanMutation.isPending}>
                Отмена
              </Button>
            </DialogClose>
            <Button onClick={handleConfirmChangePlan} disabled={changePlanMutation.isPending}>
              {changePlanMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : "Подтвердить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(planChangeSuccess)}
        onOpenChange={(open) => !open && setPlanChangeSuccess(null)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-500/15">
              <CheckCircle2 className="size-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <DialogTitle className="text-center">Тариф изменён</DialogTitle>
            <DialogDescription className="text-center">
              {planChangeSuccess && `Тариф успешно изменён на ${planChangeSuccess.label}`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-center">
            <Button onClick={() => setPlanChangeSuccess(null)}>Готово</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={enterpriseDialogOpen} onOpenChange={setEnterpriseDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Связаться с нами</DialogTitle>
            <DialogDescription>
              Расскажите о своих требованиях — мы подготовим индивидуальное предложение по тарифу Enterprise.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEnterpriseSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="enterprise-name">Имя</Label>
              <Input
                id="enterprise-name"
                value={enterpriseName}
                onChange={(e) => setEnterpriseName(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="enterprise-email">Email</Label>
              <Input
                id="enterprise-email"
                type="email"
                value={enterpriseEmail}
                onChange={(e) => setEnterpriseEmail(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="enterprise-comment">Комментарий</Label>
              <Textarea
                id="enterprise-comment"
                value={enterpriseComment}
                onChange={(e) => setEnterpriseComment(e.target.value)}
                placeholder="Расскажите о ваших требованиях"
              />
            </div>
            <Button type="submit" className="w-full">
              Отправить заявку
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
