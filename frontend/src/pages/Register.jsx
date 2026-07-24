import { Link, useNavigate } from "react-router-dom"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card"

export default function Register() {
  const navigate = useNavigate()

  function handleSubmit(event) {
    event.preventDefault()
    navigate("/dashboard")
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center gap-6 bg-secondary/40 px-6">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="absolute left-6 top-6 flex items-center gap-1.5 text-sm text-slate-500 transition-colors hover:text-slate-800"
      >
        <ArrowLeft className="size-4" />
        Назад
      </button>

      <span className="text-xl font-semibold tracking-tight">ScribeAI</span>

      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-xl">Создать аккаунт</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Имя</Label>
              <Input id="name" type="text" placeholder="Иван Иванов" required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="you@company.com" required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Пароль</Label>
              <Input id="password" type="password" required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="company">Название компании</Label>
              <Input id="company" type="text" placeholder="ООО «Компания»" required />
            </div>
            <Button type="submit" className="w-full">
              Зарегистрироваться
            </Button>
          </form>
        </CardContent>
        <CardFooter className="justify-center">
          <p className="text-sm text-muted-foreground">
            Уже есть аккаунт?{" "}
            <Link to="/login" className="text-foreground underline underline-offset-4">
              Войти
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  )
}
