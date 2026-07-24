import { useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { ArrowLeft, CheckCircle2, Send, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

const transcript = [
  { time: "00:04", speaker: "Менеджер", text: "Добрый день! Меня зовут Аружан, компания ScribeAI. Удобно сейчас говорить?" },
  { time: "00:11", speaker: "Клиент", text: "Да, здравствуйте, слушаю вас." },
  { time: "00:15", speaker: "Менеджер", text: "Расскажите, пожалуйста, с какой задачей вы к нам обратились?" },
  { time: "00:22", speaker: "Клиент", text: "Нам нужно автоматизировать заполнение CRM после звонков, менеджеры тратят на это по часу в день." },
  { time: "00:41", speaker: "Менеджер", text: "Понимаю. А какой у вас сейчас бюджет заложен на такое решение?" },
  { time: "00:50", speaker: "Клиент", text: "Ориентировочно 2-3 миллиона тенге в год, но это нужно согласовать с руководством." },
  { time: "01:12", speaker: "Менеджер", text: "Хорошо, а сроки внедрения какие рассматриваете?" },
  { time: "01:20", speaker: "Клиент", text: "Хотелось бы запустить до конца квартала, но смущает цена интеграции с amoCRM." },
  { time: "01:47", speaker: "Менеджер", text: "Интеграция с amoCRM входит в базовый тариф, дополнительно оплачивать не нужно." },
  { time: "02:03", speaker: "Клиент", text: "Отлично, тогда давайте на следующей неделе созвонимся с моим руководителем." },
]

const painPoints = [
  "Менеджеры тратят до часа в день на ручное заполнение CRM",
  "Данные о клиентах теряются между звонком и внесением в систему",
  "Нет единого стандарта конспектирования звонков",
]

const objections = [
  "Смущает стоимость интеграции с amoCRM",
  "Бюджет нужно согласовать с руководством",
]

const nextSteps = [
  "Созвониться с руководителем клиента на следующей неделе",
  "Подготовить коммерческое предложение с ценами на интеграцию",
  "Отправить демо-доступ к продукту",
]

const proposalText = `Коммерческое предложение для ТОО «Каспий Строй»

Благодарим за уделённое время! По итогам звонка предлагаем внедрить ScribeAI для автоматизации работы отдела продаж: распознавание речи, извлечение ключевых данных из звонков и автозаполнение amoCRM без ручного ввода.

Базовый тариф включает интеграцию с amoCRM без дополнительной оплаты, обработку до 500 звонков в месяц и поддержку казахско-русского микса речи. Ориентировочная стоимость — 2 400 000 ₸ в год, что укладывается в озвученный бюджет.

Внедрение занимает 5-7 рабочих дней с момента подписания договора, что позволяет запустить систему до конца текущего квартала.

Будем рады обсудить детали и ответить на вопросы вашего руководства на следующей встрече.`

export default function CallDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [activeLine, setActiveLine] = useState(null)
  const [crmDialogOpen, setCrmDialogOpen] = useState(false)
  const [proposalDialogOpen, setProposalDialogOpen] = useState(false)

  return (
    <div className="min-h-screen">
      <header className="flex items-center border-b px-8 py-5">
        <Button variant="outline" size="sm" onClick={() => navigate("/dashboard")}>
          <ArrowLeft className="size-4" />
          Назад
        </Button>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-6 py-8 lg:grid-cols-5">
        <div className="flex flex-col gap-6 lg:col-span-3">
          <Card>
            <CardContent>
              <p className="mb-3 text-sm text-muted-foreground">
                Звонок #{id} · ТОО «Каспий Строй»
              </p>
              <audio controls className="w-full">
                <source src="" type="audio/mpeg" />
                Ваш браузер не поддерживает аудио.
              </audio>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Транскрипт</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-1">
                {transcript.map((line, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setActiveLine(index)}
                    className={cn(
                      "flex w-full gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors",
                      activeLine === index
                        ? "bg-indigo-50"
                        : "hover:bg-accent/50"
                    )}
                  >
                    <span className="shrink-0 pt-0.5 text-xs tabular-nums text-muted-foreground">
                      {line.time}
                    </span>
                    <span className="flex-1">
                      <span
                        className={cn(
                          "mr-2 font-medium",
                          line.speaker === "Менеджер"
                            ? "text-primary"
                            : "text-emerald-600 dark:text-emerald-400"
                        )}
                      >
                        {line.speaker}:
                      </span>
                      {line.text}
                    </span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Бюджет клиента</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold">₸ 2 400 000 – 3 000 000</p>
              <p className="text-sm text-muted-foreground">в год, требует согласования с руководством</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Боли клиента</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-2 text-sm">
                {painPoints.map((point, index) => (
                  <li key={index} className="flex gap-2">
                    <span className="text-muted-foreground">•</span>
                    {point}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Возражения</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-2 text-sm">
                {objections.map((point, index) => (
                  <li key={index} className="flex gap-2">
                    <span className="text-muted-foreground">•</span>
                    {point}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Следующие шаги</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="flex flex-col gap-2 text-sm">
                {nextSteps.map((point, index) => (
                  <li key={index} className="flex gap-2">
                    <span className="text-muted-foreground">•</span>
                    {point}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-3">
            <Button onClick={() => setCrmDialogOpen(true)}>
              <Send className="size-4" />
              Отправить в CRM
            </Button>
            <Button variant="outline" onClick={() => setProposalDialogOpen(true)}>
              <FileText className="size-4" />
              Сгенерировать КП
            </Button>
          </div>
        </div>
      </main>

      <Dialog open={crmDialogOpen} onOpenChange={setCrmDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-500/15">
              <CheckCircle2 className="size-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <DialogTitle className="text-center">Отправлено в amoCRM</DialogTitle>
            <DialogDescription className="text-center">
              Карточка клиента и данные звонка успешно переданы в amoCRM.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="sm:justify-center">
            <DialogClose asChild>
              <Button>Готово</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={proposalDialogOpen} onOpenChange={setProposalDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Коммерческое предложение</DialogTitle>
            <DialogDescription>
              Черновик сгенерирован на основе разговора. Вы можете отредактировать текст перед отправкой.
            </DialogDescription>
          </DialogHeader>
          <Textarea readOnly value={proposalText} className="min-h-64" />
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Закрыть</Button>
            </DialogClose>
            <Button>Скачать КП</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
