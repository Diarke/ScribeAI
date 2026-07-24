import { Link } from "react-router-dom"
import { AudioLines, Sparkles, DatabaseZap } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"

const features = [
  {
    icon: AudioLines,
    title: "Распознавание речи",
    description:
      "Точная транскрипция звонков с таймкодами и разделением по спикерам — понимает казахско-русский микс.",
  },
  {
    icon: Sparkles,
    title: "AI-анализ звонка",
    description:
      "Извлекает бюджет, боли клиента, возражения, сроки и следующие шаги прямо из разговора.",
  },
  {
    icon: DatabaseZap,
    title: "Авто-заполнение CRM",
    description:
      "Отправляет структурированные данные в вашу CRM в один клик, без ручного ввода после каждого звонка.",
  },
]

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <span className="text-xl font-semibold tracking-tight">
            ScribeAI
          </span>
          <div className="flex items-center gap-3">
            <Button asChild variant="outline">
              <Link to="/login">Войти</Link>
            </Button>
            <Button asChild>
              <Link to="/register">Регистрация</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="mx-auto flex max-w-3xl flex-col items-center px-6 py-24 text-center">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            AI-ассистент для отдела продаж
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">
            ScribeAI слушает звонки менеджеров с клиентами и сам заполняет
            карточку в CRM — без конспектов, без ручного ввода после каждой
            встречи.
          </p>
          <Button asChild size="lg" className="mt-8">
            <Link to="/register">Попробовать бесплатно</Link>
          </Button>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="grid gap-6 sm:grid-cols-3">
            {features.map(({ icon: Icon, title, description }) => (
              <Card key={title}>
                <CardHeader>
                  <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-accent">
                    <Icon className="size-5" />
                  </div>
                  <CardTitle>{title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription>{description}</CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}
