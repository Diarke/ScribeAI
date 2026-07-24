import { useRef, useState } from "react"
import { Camera, KeyRound, Pencil } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import PageHeader from "@/components/PageHeader"

function getInitials(name) {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

function ProfileFieldDisplay({ label, value }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm text-slate-800">{value}</span>
    </div>
  )
}

export default function Profile() {
  const avatarInputRef = useRef(null)

  const [avatarUrl, setAvatarUrl] = useState(null)
  const [name, setName] = useState("Айгерим Мукашева")
  const [email, setEmail] = useState("aigerim@company.kz")
  const [company, setCompany] = useState("ScribeAI")
  const [phone, setPhone] = useState("+7 701 234 5678")

  const [isEditingPersonalInfo, setIsEditingPersonalInfo] = useState(false)
  const [draftName, setDraftName] = useState(name)
  const [draftEmail, setDraftEmail] = useState(email)
  const [draftCompany, setDraftCompany] = useState(company)
  const [draftPhone, setDraftPhone] = useState(phone)

  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false)
  const [oldPassword, setOldPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")

  function handleAvatarClick() {
    avatarInputRef.current?.click()
  }

  function handleAvatarSelect(event) {
    const file = event.target.files?.[0]
    if (file) setAvatarUrl(URL.createObjectURL(file))
  }

  function handleStartEdit() {
    setDraftName(name)
    setDraftEmail(email)
    setDraftCompany(company)
    setDraftPhone(phone)
    setIsEditingPersonalInfo(true)
  }

  function handleSavePersonalInfo() {
    setName(draftName)
    setEmail(draftEmail)
    setCompany(draftCompany)
    setPhone(draftPhone)
    setIsEditingPersonalInfo(false)
  }

  function handleCancelEdit() {
    setIsEditingPersonalInfo(false)
  }

  function handlePasswordSubmit(event) {
    event.preventDefault()
    setPasswordDialogOpen(false)
    setOldPassword("")
    setNewPassword("")
  }

  return (
    <>
      <PageHeader items={[{ label: "Профиль" }]} />

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 text-center">
            <div className="relative">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt=""
                  className="size-24 rounded-full object-cover"
                />
              ) : (
                <div className="flex size-24 items-center justify-center rounded-full bg-primary text-2xl font-medium text-primary-foreground">
                  {getInitials(name)}
                </div>
              )}
            </div>

            <div>
              <p className="text-lg font-semibold">{name}</p>
              <p className="text-sm text-muted-foreground">{email}</p>
            </div>

            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleAvatarSelect}
            />
            <Button type="button" variant="outline" size="sm" onClick={handleAvatarClick}>
              <Camera className="size-4" />
              Изменить фото
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Личные данные</CardTitle>
              {isEditingPersonalInfo ? (
                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={handleCancelEdit}>
                    Отмена
                  </Button>
                  <Button type="button" size="sm" onClick={handleSavePersonalInfo}>
                    Сохранить
                  </Button>
                </div>
              ) : (
                <Button type="button" variant="outline" size="sm" onClick={handleStartEdit}>
                  <Pencil className="size-4" />
                  Редактировать
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {isEditingPersonalInfo ? (
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="profile-name">Имя</Label>
                  <Input
                    id="profile-name"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="profile-email">Email</Label>
                  <Input
                    id="profile-email"
                    type="email"
                    value={draftEmail}
                    onChange={(e) => setDraftEmail(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="profile-company">Название компании</Label>
                  <Input
                    id="profile-company"
                    value={draftCompany}
                    onChange={(e) => setDraftCompany(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="profile-phone">Телефон</Label>
                  <Input
                    id="profile-phone"
                    type="tel"
                    value={draftPhone}
                    onChange={(e) => setDraftPhone(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <ProfileFieldDisplay label="Имя" value={name} />
                <ProfileFieldDisplay label="Email" value={email} />
                <ProfileFieldDisplay label="Название компании" value={company} />
                <ProfileFieldDisplay label="Телефон" value={phone} />
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Безопасность</CardTitle>
          </CardHeader>
          <CardContent>
            <Button type="button" variant="outline" onClick={() => setPasswordDialogOpen(true)}>
              <KeyRound className="size-4" />
              Сменить пароль
            </Button>
          </CardContent>
        </Card>
      </main>

      <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Сменить пароль</DialogTitle>
            <DialogDescription>
              Введите текущий пароль и новый пароль для аккаунта.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="old-password">Старый пароль</Label>
              <Input
                id="old-password"
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-password">Новый пароль</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Отмена
                </Button>
              </DialogClose>
              <Button type="submit">Сохранить пароль</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
