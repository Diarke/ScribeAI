import { useRef, useState } from "react"
import { Camera, Check, KeyRound } from "lucide-react"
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
import CrmConnectionCards from "@/components/CrmConnectionCards"

function getInitials(name) {
  return name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

function ProfileField({ id, label, type = "text", value, onChange, saved, onSave }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Input id={id} type={type} value={value} onChange={onChange} />
        <Button type="button" variant="outline" onClick={onSave} className="shrink-0">
          {saved ? (
            <>
              <Check className="size-4 text-emerald-600" />
              Сохранено
            </>
          ) : (
            "Сохранить"
          )}
        </Button>
      </div>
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
  const [savedField, setSavedField] = useState(null)

  const [crmConnected, setCrmConnected] = useState({ amocrm: true })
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

  function handleSaveField(field) {
    setSavedField(field)
    setTimeout(() => {
      setSavedField((prev) => (prev === field ? null : prev))
    }, 1500)
  }

  function handleConnectCrm(id) {
    setCrmConnected((prev) => ({ ...prev, [id]: true }))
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
            <CardTitle>Личные данные</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-5">
              <ProfileField
                id="profile-name"
                label="Имя"
                value={name}
                onChange={(e) => setName(e.target.value)}
                saved={savedField === "name"}
                onSave={() => handleSaveField("name")}
              />
              <ProfileField
                id="profile-email"
                label="Email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                saved={savedField === "email"}
                onSave={() => handleSaveField("email")}
              />
              <ProfileField
                id="profile-company"
                label="Название компании"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                saved={savedField === "company"}
                onSave={() => handleSaveField("company")}
              />
              <ProfileField
                id="profile-phone"
                label="Телефон"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                saved={savedField === "phone"}
                onSave={() => handleSaveField("phone")}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Подключенные CRM</CardTitle>
          </CardHeader>
          <CardContent>
            <CrmConnectionCards connected={crmConnected} onConnect={handleConnectCrm} />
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
