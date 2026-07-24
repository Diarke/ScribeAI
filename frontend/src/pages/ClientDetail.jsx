import { useEffect, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { format } from "date-fns"
import {
  CheckCircle2,
  Send,
  FileText,
  ChevronRight,
  Bot,
  Sparkles,
  Plus,
  Paperclip,
  Image as ImageIcon,
  File as FileIcon,
  X,
  Star,
  Download,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
import PageHeader from "@/components/PageHeader"
import CallUploadForm from "@/components/CallUploadForm"
import { cn } from "@/lib/utils"
import {
  getClientById,
  getCallsByClientId,
  statusVariants,
  addCall,
  nextCallId,
  toggleFavorite,
} from "@/data/mockData"

const proposalText = `Коммерческое предложение

Благодарим за уделённое время! По итогам звонков предлагаем внедрить ScribeAI для автоматизации работы отдела продаж: распознавание речи, извлечение ключевых данных из звонков и автозаполнение amoCRM без ручного ввода.

Базовый тариф включает интеграцию с amoCRM без дополнительной оплаты, обработку до 500 звонков в месяц и поддержку казахско-русского микса речи.

Внедрение занимает 5-7 рабочих дней с момента подписания договора.

Будем рады обсудить детали и ответить на вопросы вашего руководства на следующей встрече.`

function getAttachmentIcon(type) {
  return type === "image" ? ImageIcon : FileIcon
}

const PLACEHOLDER_IMAGE_SRC =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='800' height='600'>
      <rect width='800' height='600' fill='#e2e8f0'/>
      <g fill='#94a3b8'>
        <circle cx='260' cy='220' r='60'/>
        <path d='M120 480 L320 300 L460 420 L560 320 L700 480 Z'/>
      </g>
      <text x='400' y='560' font-family='sans-serif' font-size='26' fill='#64748b' text-anchor='middle'>Превью недоступно (заглушка)</text>
    </svg>`
  )

const quickPrompts = ["Главные возражения", "Итоги всех звонков", "Что делать дальше"]

export default function ClientDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const noteFileInputRef = useRef(null)
  const chatFileInputRef = useRef(null)
  const messagesEndRef = useRef(null)

  const client = getClientById(id)

  const [clientCalls, setClientCalls] = useState(() => getCallsByClientId(id))
  const [crmDialogOpen, setCrmDialogOpen] = useState(false)
  const [proposalDialogOpen, setProposalDialogOpen] = useState(false)
  const [addCallDialogOpen, setAddCallDialogOpen] = useState(false)
  const [attachmentPreview, setAttachmentPreview] = useState(null)

  const [messages, setMessages] = useState([])
  const [chatInput, setChatInput] = useState("")
  const [isAssistantTyping, setIsAssistantTyping] = useState(false)
  const [hasUserSentMessage, setHasUserSentMessage] = useState(false)

  const [noteText, setNoteText] = useState("")
  const [noteAttachment, setNoteAttachment] = useState(null)
  const [savedNotes, setSavedNotes] = useState([])
  const [isFavorite, setIsFavorite] = useState(false)

  useEffect(() => {
    const freshClient = getClientById(id)
    if (!freshClient) return

    const freshCalls = getCallsByClientId(id)
    setClientCalls(freshCalls)
    setSavedNotes(freshClient.notes)
    setIsFavorite(Boolean(freshClient.favorite))
    setNoteText("")
    setNoteAttachment(null)
    setIsAssistantTyping(false)
    setHasUserSentMessage(false)
    setMessages([
      {
        role: "assistant",
        text: `Я проанализировал ${freshCalls.length} ${freshCalls.length === 1 ? "звонок" : "звонка"} с этим клиентом. Спрашивайте про бюджет, боли, возражения или следующие шаги.`,
      },
      { role: "user", text: "Какие были главные возражения за все звонки?" },
      {
        role: "assistant",
        text:
          freshClient.objections.length > 0
            ? `Главные возражения: ${freshClient.objections.join("; ")}.`
            : "По всем звонкам возражений пока не выявлено.",
      },
    ])
  }, [id])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: "end" })
  }, [messages, isAssistantTyping])

  if (!client) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
        <h1 className="text-2xl font-semibold">Клиент не найден</h1>
      </div>
    )
  }

  function handleSendMessage(event) {
    event.preventDefault()
    const text = chatInput.trim()
    if (!text) return

    setMessages((prev) => [...prev, { role: "user", text }])
    setChatInput("")
    setHasUserSentMessage(true)
    setIsAssistantTyping(true)

    setTimeout(() => {
      setIsAssistantTyping(false)
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `Судя по звонкам с ${client.name}, бюджет — ${client.budget}. Главное возражение: ${client.objections[0] ?? "не выявлено"}.`,
        },
      ])
    }, 1200)
  }

  function handleChatKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      handleSendMessage(event)
    }
  }

  function handleQuickPrompt(prompt) {
    setChatInput(prompt)
  }

  function handleChatAttachClick() {
    chatFileInputRef.current?.click()
  }

  function handleChatFileSelect(event) {
    const file = event.target.files?.[0]
    if (!file) return

    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        attachment: {
          name: file.name,
          type: file.type.startsWith("image/") ? "image" : "document",
        },
      },
    ])
    setHasUserSentMessage(true)
    setIsAssistantTyping(true)

    setTimeout(() => {
      setIsAssistantTyping(false)
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Файл получен, учту его в следующем анализе по этому клиенту." },
      ])
    }, 1200)

    event.target.value = ""
  }

  function handleAttachClick() {
    noteFileInputRef.current?.click()
  }

  function handleNoteFileSelect(event) {
    const file = event.target.files?.[0]
    if (file) setNoteAttachment(file)
  }

  function handleRemoveAttachment() {
    setNoteAttachment(null)
    if (noteFileInputRef.current) noteFileInputRef.current.value = ""
  }

  function handleSaveNote(event) {
    event.preventDefault()
    const text = noteText.trim()
    if (!text) return

    setSavedNotes((prev) => [
      {
        id: Date.now(),
        text,
        date: format(new Date(), "dd.MM.yyyy"),
        attachment: noteAttachment
          ? {
              name: noteAttachment.name,
              type: noteAttachment.type.startsWith("image/") ? "image" : "document",
              src: URL.createObjectURL(noteAttachment),
            }
          : null,
      },
      ...prev,
    ])
    setNoteText("")
    handleRemoveAttachment()
  }

  function handleToggleFavorite() {
    toggleFavorite(client.id)
    setIsFavorite((prev) => !prev)
  }

  function handleAddCall({ date }) {
    const newCall = {
      id: nextCallId(),
      clientId: client.id,
      date: format(date, "dd.MM.yyyy"),
      duration: "00:00",
      status: "В обработке",
      summary: null,
      transcript: [],
    }
    addCall(newCall)
    setClientCalls(getCallsByClientId(id))
    setAddCallDialogOpen(false)
  }

  const processedCalls = clientCalls.filter((call) => call.status === "Обработан").length
  const pendingCalls = clientCalls.filter((call) => call.status === "В обработке").length
  const errorCalls = clientCalls.filter((call) => call.status === "Ошибка").length
  const summaryTrendText =
    client.objections.length > 0
      ? "Есть открытые возражения — стоит закрыть их на следующем звонке."
      : "Явных возражений не выявлено — можно двигаться к сделке."

  return (
    <>
      <PageHeader
        items={[
          { label: "Звонки", to: "/dashboard" },
          { label: client.name },
        ]}
      />

      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{client.name}</h1>
            <button
              type="button"
              onClick={handleToggleFavorite}
              aria-label={isFavorite ? "Убрать из избранного" : "В избранное"}
              title={isFavorite ? "Убрать из избранного" : "В избранное"}
              className="flex size-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-accent hover:text-amber-400"
            >
              <Star className={cn("size-5", isFavorite && "fill-amber-400 text-amber-400")} />
            </button>
          </div>

          <div className="flex items-center gap-3">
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

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Звонки с клиентом</CardTitle>
                    <Button size="sm" variant="outline" onClick={() => setAddCallDialogOpen(true)}>
                      <Plus className="size-4" />
                      Добавить звонок
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-1">
                    {clientCalls.map((call) => (
                      <button
                        key={call.id}
                        type="button"
                        onClick={() => navigate(`/calls/${call.id}`)}
                        className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-3 text-left text-sm transition-colors hover:bg-accent/50"
                      >
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium">Звонок от {call.date}</span>
                          <span className="text-xs text-muted-foreground">
                            Длительность {call.duration}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge variant={statusVariants[call.status]}>{call.status}</Badge>
                          <ChevronRight className="size-4 text-slate-400" />
                        </div>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Краткая сводка</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="flex flex-col gap-2 text-sm">
                    <li>
                      Всего звонков:{" "}
                      <span className="font-medium text-slate-800">{clientCalls.length}</span>
                    </li>
                    <li className="text-muted-foreground">
                      {processedCalls} обработано · {pendingCalls} в обработке · {errorCalls} с
                      ошибкой
                    </li>
                    <li>{summaryTrendText}</li>
                  </ul>
                </CardContent>
              </Card>
            </div>

            <Card className="gap-0 py-0">
              <div className="grid grid-cols-1 sm:grid-cols-2">
                <div className="p-5">
                  <CardTitle className="mb-2">Бюджет клиента</CardTitle>
                  <p className="text-2xl font-semibold">{client.budget}</p>
                  <p className="text-sm text-muted-foreground">последнее известное значение</p>
                </div>

                <div className="border-t border-slate-100 p-5 sm:border-t-0 sm:border-l">
                  <CardTitle className="mb-2">Боли клиента</CardTitle>
                  <ul className="flex flex-col gap-2 text-sm">
                    {client.pains.map((point, index) => (
                      <li key={index} className="flex gap-2">
                        <span className="text-muted-foreground">•</span>
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-t border-slate-100 p-5">
                  <CardTitle className="mb-2">Возражения</CardTitle>
                  {client.objections.length > 0 ? (
                    <ul className="flex flex-col gap-2 text-sm">
                      {client.objections.map((point, index) => (
                        <li key={index} className="flex gap-2">
                          <span className="text-muted-foreground">•</span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">Не выявлено</p>
                  )}
                </div>

                <div className="border-t border-slate-100 p-5 sm:border-l">
                  <CardTitle className="mb-2">Следующие шаги</CardTitle>
                  <ul className="flex flex-col gap-2 text-sm">
                    {client.nextSteps.map((point, index) => (
                      <li key={index} className="flex gap-2">
                        <span className="text-muted-foreground">•</span>
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Card>
          </div>

          <div className="lg:sticky lg:top-6">
            <Card className="flex h-[calc(100vh-120px)] flex-col">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bot className="size-4" />
                  AI-ассистент
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-3 overflow-hidden">
                <p className="shrink-0 text-sm font-medium text-slate-800">
                  Спросите об этом клиенте
                </p>

                <div className="flex flex-1 flex-col gap-3 overflow-y-auto pr-1">
                  {messages.map((message, index) => (
                    <div
                      key={index}
                      className={cn(
                        "flex items-end gap-2",
                        message.role === "user" ? "justify-end" : "justify-start"
                      )}
                    >
                      {message.role === "assistant" && (
                        <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-indigo-100">
                          <Sparkles className="size-3.5 text-indigo-600" />
                        </div>
                      )}
                      <div
                        className={cn(
                          "max-w-[80%] px-3 py-2 text-sm",
                          message.role === "user"
                            ? "rounded-2xl rounded-br-sm bg-indigo-500 text-white"
                            : "rounded-2xl rounded-bl-sm bg-slate-50 text-slate-800"
                        )}
                      >
                        {message.attachment ? (
                          <span className="flex items-center gap-1.5">
                            {message.attachment.type === "image" ? (
                              <ImageIcon className="size-4 shrink-0" />
                            ) : (
                              <FileIcon className="size-4 shrink-0" />
                            )}
                            {message.attachment.name}
                          </span>
                        ) : (
                          message.text
                        )}
                      </div>
                    </div>
                  ))}

                  {isAssistantTyping && (
                    <div className="flex items-end justify-start gap-2">
                      <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-indigo-100">
                        <Sparkles className="size-3.5 text-indigo-600" />
                      </div>
                      <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-slate-50 px-3 py-2.5">
                        <span className="size-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
                        <span className="size-1.5 animate-bounce rounded-full bg-slate-400" />
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {!hasUserSentMessage && (
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {quickPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => handleQuickPrompt(prompt)}
                        className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-800"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={handleSendMessage} className="flex shrink-0 items-end gap-2">
                  <input
                    ref={chatFileInputRef}
                    type="file"
                    accept="image/*,.pdf,.doc,.docx,.txt"
                    className="hidden"
                    onChange={handleChatFileSelect}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="shrink-0"
                    onClick={handleChatAttachClick}
                    aria-label="Прикрепить файл"
                    title="Прикрепить файл"
                  >
                    <Paperclip className="size-4" />
                  </Button>
                  <Textarea
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={handleChatKeyDown}
                    placeholder="Спросите про этого клиента..."
                    rows={1}
                    className="min-h-9 max-h-32 resize-none"
                  />
                  <Button type="submit" className="shrink-0">
                    Отправить
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Заметки</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveNote} className="flex flex-col gap-3">
              <Textarea
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Добавьте заметку по клиенту..."
                className="min-h-20"
              />

              {noteAttachment && (
                <div className="flex w-fit items-center gap-2 rounded-md border bg-slate-50 px-3 py-2 text-sm">
                  {(() => {
                    const Icon = getAttachmentIcon(
                      noteAttachment.type.startsWith("image/") ? "image" : "document"
                    )
                    return <Icon className="size-4 text-muted-foreground" />
                  })()}
                  <span>{noteAttachment.name}</span>
                  <button
                    type="button"
                    onClick={handleRemoveAttachment}
                    className="text-muted-foreground transition-colors hover:text-slate-800"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              )}

              <input
                ref={noteFileInputRef}
                type="file"
                accept="image/*,.pdf,.doc,.docx,.txt"
                className="hidden"
                onChange={handleNoteFileSelect}
              />

              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={handleAttachClick}>
                  <Paperclip className="size-4" />
                  Прикрепить файл
                </Button>
                <Button type="submit" size="sm" disabled={!noteText.trim()}>
                  Сохранить заметку
                </Button>
              </div>
            </form>

            {savedNotes.length > 0 && (
              <div className="mt-6 flex flex-col gap-3 border-t pt-6">
                {savedNotes.map((note) => {
                  const Icon = note.attachment ? getAttachmentIcon(note.attachment.type) : null

                  return (
                    <div key={note.id} className="rounded-md border p-3">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">{note.date}</span>
                        {note.attachment && (
                          <button
                            type="button"
                            onClick={() => setAttachmentPreview(note.attachment)}
                            className="flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-slate-50 hover:text-slate-800"
                          >
                            <Icon className="size-3.5" />
                            {note.attachment.name}
                          </button>
                        )}
                      </div>
                      <p className="text-sm">{note.text}</p>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      <Dialog open={crmDialogOpen} onOpenChange={setCrmDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-500/15">
              <CheckCircle2 className="size-6 text-emerald-600 dark:text-emerald-400" />
            </div>
            <DialogTitle className="text-center">Отправлено в amoCRM</DialogTitle>
            <DialogDescription className="text-center">
              Карточка клиента успешно передана в amoCRM.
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
              Черновик сгенерирован на основе всех звонков с клиентом. Вы можете отредактировать текст перед отправкой.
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

      <Dialog open={addCallDialogOpen} onOpenChange={setAddCallDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Добавить звонок</DialogTitle>
            <DialogDescription>
              Загрузите запись разговора с {client.name} — она появится в списке звонков после обработки.
            </DialogDescription>
          </DialogHeader>
          <CallUploadForm
            showClientNameField={false}
            submitLabel="Загрузить звонок"
            onComplete={handleAddCall}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(attachmentPreview)}
        onOpenChange={(open) => !open && setAttachmentPreview(null)}
      >
        {attachmentPreview?.type === "image" ? (
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{attachmentPreview.name}</DialogTitle>
            </DialogHeader>
            <img
              src={attachmentPreview.src || PLACEHOLDER_IMAGE_SRC}
              alt={attachmentPreview.name}
              className="max-h-[70vh] w-full rounded-md object-contain"
            />
          </DialogContent>
        ) : (
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-slate-100">
                <FileIcon className="size-7 text-slate-500" />
              </div>
              <DialogTitle className="text-center">{attachmentPreview?.name}</DialogTitle>
              <DialogDescription className="text-center">
                Документ, прикреплённый к заметке.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="sm:justify-center">
              {attachmentPreview?.src ? (
                <Button asChild>
                  <a href={attachmentPreview.src} download={attachmentPreview.name}>
                    <Download className="size-4" />
                    Скачать
                  </a>
                </Button>
              ) : (
                <Button disabled>
                  <Download className="size-4" />
                  Скачать
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}
