import { useState } from "react"
import { Link } from "react-router-dom"
import {
  AudioLines,
  Sparkles,
  DatabaseZap,
  FileText,
  Bot,
  BarChart3,
  Clock,
  AlertTriangle,
  PenLine,
  Check,
  Plug,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"
import Logo from "@/components/Logo"
import { useAuth } from "@/lib/AuthContext"

const navLinks = [
  { label: "Возможности", href: "#features" },
  { label: "Как это работает", href: "#how-it-works" },
  { label: "Тарифы", href: "#pricing" },
]

const pains = [
  {
    icon: Clock,
    title: "Час на конспект после каждого звонка",
    description:
      "Менеджеры вручную пересказывают разговор, чтобы ничего не забыть — время уходит вместо новых продаж.",
  },
  {
    icon: AlertTriangle,
    title: "Договорённости теряются",
    description:
      "Бюджет, сроки и возражения клиента остаются в голове менеджера, а не в карточке CRM.",
  },
  {
    icon: PenLine,
    title: "КП готовится вручную",
    description:
      "На сборку коммерческого предложения после звонка уходит ещё полчаса-час рабочего времени.",
  },
]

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
  {
    icon: FileText,
    title: "Генератор КП",
    description:
      "Собирает черновик коммерческого предложения на основе разговора за несколько секунд.",
  },
  {
    icon: Bot,
    title: "AI-чат по клиенту",
    description:
      "Задавайте вопросы по истории звонков с клиентом и получайте ответы на основе всех разговоров.",
  },
  {
    icon: BarChart3,
    title: "Аналитика",
    description:
      "Динамика звонков, топ возражений и конверсия — на понятных графиках в одном месте.",
  },
]

const steps = [
  {
    number: "1",
    title: "Загрузите звонок",
    description: "Перетащите аудиозапись разговора с клиентом в ScribeAI.",
  },
  {
    number: "2",
    title: "AI распознаёт речь",
    description: "Система разбирает запись на реплики менеджера и клиента.",
  },
  {
    number: "3",
    title: "Извлекает данные",
    description: "Бюджет, боли, возражения и следующие шаги — автоматически.",
  },
  {
    number: "4",
    title: "Заполняет CRM",
    description: "Карточка клиента обновляется, а черновик КП готов к отправке.",
  },
]

const plans = [
  {
    id: "starter",
    name: "Starter",
    description: "Для одного менеджера, который хочет попробовать.",
    monthlyPriceUsd: 49,
    monthlyPriceTenge: 25000,
    features: [
      "50 часов аудио в месяц",
      "AI Summary",
      "Распознавание речи (STT)",
      "Авто-заполнение CRM",
      "amoCRM / Bitrix24",
    ],
  },
  {
    id: "professional",
    name: "Professional",
    description: "Для отдела продаж, который хочет расти быстрее.",
    monthlyPriceUsd: 149,
    monthlyPriceTenge: 75000,
    popular: true,
    features: [
      "300 часов аудио в месяц",
      "Всё из тарифа Starter",
      "AI-чат по клиентам",
      "Аналитика возражений",
      "Follow-up",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    description: "Для компаний с несколькими отделами продаж.",
    custom: true,
    features: [
      "Custom лимит",
      "On-premise",
      "SSO",
      "SLA",
      "Кастомные интеграции",
    ],
  },
]

const footerLinks = {
  Продукт: [
    { label: "Возможности", href: "#features" },
    { label: "Как это работает", href: "#how-it-works" },
    { label: "Тарифы", href: "#pricing" },
  ],
  Компания: [{ label: "О нас" }, { label: "Блог" }, { label: "Контакты" }],
  Правовое: [
    { label: "Условия использования" },
    { label: "Конфиденциальность" },
    { label: "Договор оферты" },
  ],
}

function formatTenge(amount) {
  return `₸ ${Math.round(amount).toLocaleString("ru-RU")}`
}

export default function Landing() {
  const [isYearly, setIsYearly] = useState(false)
  const { isAuthenticated } = useAuth()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 border-b bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Logo />

          <nav className="hidden items-center gap-8 md:flex">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-sm text-slate-600 transition-colors hover:text-slate-900"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Button asChild>
                <Link to="/dashboard">В личный кабинет</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="outline">
                  <Link to="/login">Войти</Link>
                </Button>
                <Button asChild>
                  <Link to="/register">Начать бесплатно</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="mx-auto flex max-w-3xl flex-col items-center px-6 py-24 text-center">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            AI-ассистент, который сам заполняет CRM после звонка с клиентом
          </h1>
          <p className="mt-6 text-lg text-muted-foreground">
            ScribeAI распознаёт казахско-русскую речь, анализирует разговор менеджера с клиентом
            и автоматизирует рутину продаж — от конспекта до коммерческого предложения.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link to="/register">Попробовать бесплатно</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#how-it-works">Смотреть демо</a>
            </Button>
          </div>
        </section>

        {/* Знакомо? */}
        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Знакомо?</h2>
            <p className="mt-3 text-muted-foreground">
              Так выглядит обычный день менеджера по продажам без автоматизации.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-3">
            {pains.map(({ icon: Icon, title, description }) => (
              <Card key={title}>
                <CardHeader>
                  <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-rose-50">
                    <Icon className="size-5 text-rose-600" />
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

        {/* Features */}
        <section id="features" className="scroll-mt-20 bg-slate-50 py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Всё, что нужно отделу продаж
              </h2>
              <p className="mt-3 text-muted-foreground">
                От распознавания речи до готового коммерческого предложения — в одном продукте.
              </p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, description }) => (
                <Card key={title} className="bg-white">
                  <CardHeader>
                    <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-indigo-50">
                      <Icon className="size-5 text-indigo-600" />
                    </div>
                    <CardTitle>{title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription>{description}</CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Как это работает
              </h2>
              <p className="mt-3 text-muted-foreground">
                От аудиозаписи до заполненной карточки клиента — четыре шага.
              </p>
            </div>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step) => (
                <div key={step.number} className="flex flex-col items-center text-center">
                  <div className="mb-4 flex size-11 items-center justify-center rounded-full bg-indigo-500 text-lg font-semibold text-white">
                    {step.number}
                  </div>
                  <h3 className="font-semibold text-slate-800">{step.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Integrations */}
        <section className="bg-slate-50 py-24">
          <div className="mx-auto max-w-6xl px-6 text-center">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Работает с вашей CRM
            </h2>
            <p className="mt-3 text-muted-foreground">
              Отправляйте данные звонков напрямую в привычную систему.
            </p>
            <div className="mt-10 flex flex-wrap items-center justify-center gap-6">
              <div className="flex items-center gap-3 rounded-xl border bg-white px-8 py-5 shadow-sm">
                <Plug className="size-6 text-indigo-600" />
                <span className="text-lg font-semibold text-slate-800">amoCRM</span>
              </div>
              <div className="flex items-center gap-3 rounded-xl border bg-white px-8 py-5 shadow-sm">
                <Plug className="size-6 text-indigo-600" />
                <span className="text-lg font-semibold text-slate-800">Bitrix24</span>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="scroll-mt-20 py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto mb-8 max-w-2xl text-center">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Тарифы</h2>
              <p className="mt-3 text-muted-foreground">
                Выберите план под размер вашего отдела продаж.
              </p>
            </div>

            <div className="mb-10 flex items-center justify-center gap-3">
              <span
                className={cn(
                  "text-sm font-medium",
                  !isYearly ? "text-slate-800" : "text-muted-foreground"
                )}
              >
                Помесячно
              </span>
              <Switch checked={isYearly} onCheckedChange={setIsYearly} />
              <span
                className={cn(
                  "text-sm font-medium",
                  isYearly ? "text-slate-800" : "text-muted-foreground"
                )}
              >
                Годовая
              </span>
              <Badge variant="success">-20%</Badge>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
              {plans.map((plan) => {
                const usdPrice = isYearly ? plan.monthlyPriceUsd * 0.8 : plan.monthlyPriceUsd
                const tengePrice = isYearly ? plan.monthlyPriceTenge * 0.8 : plan.monthlyPriceTenge

                return (
                  <Card
                    key={plan.id}
                    className={cn(
                      "relative flex flex-col",
                      plan.popular && "border-2 border-indigo-500 shadow-md"
                    )}
                  >
                    {plan.popular && (
                      <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-indigo-500 text-white hover:bg-indigo-500">
                        Популярный выбор
                      </Badge>
                    )}
                    <CardHeader>
                      <CardTitle>{plan.name}</CardTitle>
                      <CardDescription>{plan.description}</CardDescription>
                      <div className="mt-4 flex items-baseline gap-1">
                        {plan.custom ? (
                          <span className="text-3xl font-semibold text-slate-800">Custom</span>
                        ) : (
                          <>
                            <span className="text-3xl font-semibold text-slate-800">
                              ${Math.round(usdPrice)}
                            </span>
                            <span className="text-sm text-muted-foreground">
                              / мес (~{formatTenge(tengePrice)})
                            </span>
                          </>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-1 flex-col gap-6">
                      <ul className="flex flex-1 flex-col gap-3 text-sm">
                        {plan.features.map((feature) => (
                          <li key={feature} className="flex items-start gap-2">
                            <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      {plan.custom ? (
                        <Button asChild variant="outline">
                          <a href="mailto:sales@scribeai.io?subject=Enterprise%20ScribeAI">
                            Связаться с нами
                          </a>
                        </Button>
                      ) : (
                        <Button asChild variant={plan.popular ? "default" : "outline"}>
                          <Link to="/register">Выбрать план</Link>
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-indigo-500 py-20">
          <div className="mx-auto flex max-w-3xl flex-col items-center px-6 text-center">
            <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Начните бесплатно уже сегодня
            </h2>
            <p className="mt-4 text-lg text-indigo-100">
              Загрузите первый звонок и посмотрите, как ScribeAI заполнит карточку клиента за вас.
            </p>
            <Button asChild size="lg" variant="secondary" className="mt-8">
              <Link to="/register">Попробовать бесплатно</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-1">
              <Logo />
              <p className="mt-3 text-sm text-muted-foreground">
                AI-ассистент для отдела продаж: слушает звонки и сам заполняет CRM.
              </p>
            </div>

            {Object.entries(footerLinks).map(([column, links]) => (
              <div key={column}>
                <h3 className="text-sm font-semibold text-slate-800">{column}</h3>
                <ul className="mt-4 flex flex-col gap-3">
                  {links.map((link) => (
                    <li key={link.label}>
                      {link.href ? (
                        <a
                          href={link.href}
                          className="text-sm text-muted-foreground transition-colors hover:text-slate-800"
                        >
                          {link.label}
                        </a>
                      ) : (
                        <span className="cursor-default text-sm text-slate-400">
                          {link.label}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-12 border-t pt-6 text-center text-sm text-muted-foreground">
            © 2026 ScribeAI. Все права защищены.
          </div>
        </div>
      </footer>
    </div>
  )
}
