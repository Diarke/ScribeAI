import { useEffect, useState } from "react"
import { toast } from "sonner"
import { KeyRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import PageHeader from "@/components/PageHeader"
import { getMe } from "@/lib/auth"

function getInitials(name) {
  if (!name) return "?"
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
      <span className="text-sm text-slate-800">{value || "—"}</span>
    </div>
  )
}

export default function Profile() {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    getMe()
      .then((data) => {
        if (!cancelled) setUser(data)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  if (isLoading) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </main>
    )
  }

  if (!user) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
        <h1 className="text-2xl font-semibold">Не удалось загрузить профиль</h1>
      </div>
    )
  }

  return (
    <>
      <PageHeader items={[{ label: "Профиль" }]} />

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-10">
        <Card>
          <CardContent className="flex flex-col items-center gap-4 text-center">
            {user.avatar_url ? (
              <img src={user.avatar_url} alt="" className="size-24 rounded-full object-cover" />
            ) : (
              <div className="flex size-24 items-center justify-center rounded-full bg-primary text-2xl font-medium text-primary-foreground">
                {getInitials(user.name)}
              </div>
            )}

            <div>
              <p className="text-lg font-semibold">{user.name}</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Личные данные</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col gap-4">
              <ProfileFieldDisplay label="Имя" value={user.name} />
              <ProfileFieldDisplay label="Email" value={user.email} />
              <ProfileFieldDisplay label="Название компании" value={user.company_name} />
              <ProfileFieldDisplay label="Телефон" value={user.phone} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Безопасность</CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              type="button"
              variant="outline"
              onClick={() => toast.info("Смена пароля управляется через восстановление доступа на странице входа")}
            >
              <KeyRound className="size-4" />
              Сменить пароль
            </Button>
          </CardContent>
        </Card>
      </main>
    </>
  )
}
