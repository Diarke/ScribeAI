import { useEffect, useRef, useState } from "react"
import { useNavigate, useParams } from "react-router-dom"
import { toast } from "sonner"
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
  Loader2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Skeleton } from "@/components/ui/skeleton"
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
import { api } from "@/lib/api"

const statusVariants = {
  completed: "success",
  processing: "warning",
  pending: "warning",
  error: "destructive",
}

const statusLabels = {
  completed: "Обработан",
  processing: "В обработке",
  pending: "В обработке",
  error: "Ошибка",
}

function getAttachmentIcon(type) {
  return type === "image" ? ImageIcon : FileIcon
}

const quickPrompts = ["Главные возражения", "Итоги всех звонков", "Что делать дальше"]

export default function ClientDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const noteFileInputRef = useRef(null)
  const chatFileInputRef = useRef(null)
  const messagesEndRef = useRef(null)

  const [client, setClient] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  const [crmDialogOpen, setCrmDialogOpen] = useState(false)
  const [isSendingToCrm, setIsSendingToCrm] = useState(false)
  const [proposalDialogOpen, setProposalDialogOpen] = useState(false)
  const [proposalText, setProposalText] = useState("")
  const [isGeneratingProposal, setIsGeneratingProposal] = useState(false)
  const [addCallDialogOpen, setAddCallDialogOpen] = useState(false)
  const [attachmentPreview, setAttachmentPreview] = useState(null)

  const [messages, setMessages] = useState([])
  const [isChatLoading, setIsChatLoading] = useState(true)
  const [chatInput, setChatInput] = useState("")
  const [isAssistantTyping, setIsAssistantTyping] = useState(false)

  const [noteText, setNoteText] = useState("")
  const [noteAttachment, setNoteAttachment] = useState(null)
  const [savedNotes, setSavedNotes] = useState([])
  const [isNotesLoading, setIsNotesLoading] = useState(true)
  const [isSavingNote, setIsSavingNote] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      setIsLoading(true)
      setIsChatLoading(true)
      setIsNotesLoading(true)
      try {
        const clientData = await api.get(`/clients/${id}`)
        if (cancelled) return
        setClient(clientData)
      } catch {
        if (!cancelled) setClient(null)
      } finally {
        if (!cancelled) setIsLoading(false)
      }

      try {
        const chatMessages = await api.get(`/clients/${id}/chat`)
        if (!cancelled) setMessages(chatMessages)
      } catch {
        // toast already shown
      } finally {
        if (!cancelled) setIsChatLoading(false)
      }

      try {
        const notes = await api.get(`/clients/${id}/notes`)
        if (!cancelled) setSavedNotes(notes)
      } catch {
        // toast already shown
      } finally {
        if (!cancelled) setIsNotesLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: "end" })
  }, [messages, isAssistantTyping])

  if (isLoading) {
    return (
      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-8">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </main>
    )
  }

  if (!client) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
        <h1 className="text-2xl font-semibold">Клиент не найден</h1>
      </div>
    )
  }

  async function handleSendMessage(event) {
    event.preventDefault()
    const text = chatInput.trim()
    if (!text) return

    setMessages((prev) => [
      ...prev,
      { id: `temp-${Date.now()}`, role: "user", content: text },
    ])
    setChatInput("")
    setIsAssistantTyping(true)

    try {
      const response = await api.post(`/clients/${id}/chat`, { message: text })
      setMessages((prev) => [
        ...prev.filter((m) => !String(m.id).startsWith("temp-")),
        response.user_message,
        response.assistant_message,
      ])
    } catch {
      setMessages((prev) => prev.filter((m) => !String(m.id).startsWith("temp-")))
    } finally {
      setIsAssistantTyping(false)
    }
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

  async function handleChatFileSelect(event) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return

    setIsAssistantTyping(true)
    try {
      const formData = new FormData()
      formData.append("file", file)
      const uploaded = await api.postForm(`/clients/${id}/chat/attachment`, formData)

      setMessages((prev) => [
        ...prev,
        {
          id: `temp-${Date.now()}`,
          role: "user",
          content: "",
          attachment_url: uploaded.url,
          attachment_name: uploaded.name,
        },
      ])
    } catch {
      // toast already shown
    } finally {
      setIsAssistantTyping(false)
    }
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

  async function handleSaveNote(event) {
    event.preventDefault()
    const text = noteText.trim()
    if (!text) return

    setIsSavingNote(true)
    try {
      const formData = new FormData()
      formData.append("text", text)
      if (noteAttachment) formData.append("file", noteAttachment)

      const note = await api.postForm(`/clients/${id}/notes`, formData)
      setSavedNotes((prev) => [note, ...prev])
      setNoteText("")
      handleRemoveAttachment()
    } catch {
      // toast already shown
    } finally {
      setIsSavingNote(false)
    }
  }

  async function handleToggleFavorite() {
    setClient((prev) => ({ ...prev, is_favorite: !prev.is_favorite }))
    try {
      await api.patch(`/clients/${id}/favorite`)
    } catch {
      setClient((prev) => ({ ...prev, is_favorite: !prev.is_favorite }))
    }
  }

  function handleAddCall(call) {
    setAddCallDialogOpen(false)
    navigate(`/calls/${call.id}`)
  }

  async function handleSendToCrm(provider) {
    setIsSendingToCrm(true)
    try {
      await api.post(`/clients/${id}/send-to-crm?provider=${provider}`)
      toast.success("Карточка клиента успешно передана в CRM")
      setCrmDialogOpen(false)
    } catch {
      // api client already shows a toast
    } finally {
      setIsSendingToCrm(false)
    }
  }

  async function handleOpenProposalDialog() {
    setProposalDialogOpen(true)
    setIsGeneratingProposal(true)
    try {
      const response = await api.post(`/clients/${id}/generate-proposal`)
      setProposalText(response.content)
    } catch {
      setProposalDialogOpen(false)
    } finally {
      setIsGeneratingProposal(false)
    }
  }

  const clientCalls = client.calls
  const processedCalls = clientCalls.filter((call) => call.status === "completed").length
  const pendingCalls = clientCalls.filter(
    (call) => call.status === "processing" || call.status === "pending"
  ).length
  const errorCalls = clientCalls.filter((call) => call.status === "error").length
  const objections = client.latest_analysis?.objections ?? []
  const painPoints = client.latest_analysis?.pain_points ?? []
  const nextSteps = client.latest_analysis?.next_steps ?? []
  const summaryTrendText =
    objections.length > 0
      ? "Есть открытые возражения — стоит закрыть их на следующем звонке."
      : "Явных возражений не выявлено — можно двигаться к сделке."

  return (
    <>
      <PageHeader
        items={[
          { label: "Звонки", to: "/dashboard" },
          { label: client.company_name },
        ]}
      />

      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{client.company_name}</h1>
            <button
              type="button"
              onClick={handleToggleFavorite}
              aria-label={client.is_favorite ? "Убрать из избранного" : "В избранное"}
              title={client.is_favorite ? "Убрать из избранного" : "В избранное"}
              className="flex size-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-accent hover:text-amber-400"
            >
              <Star className={cn("size-5", client.is_favorite && "fill-amber-400 text-amber-400")} />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <Button onClick={() => setCrmDialogOpen(true)}>
              <Send className="size-4" />
              Отправить в CRM
            </Button>
            <Button variant="outline" onClick={handleOpenProposalDialog}>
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
                  {clientCalls.length === 0 ? (
                    <p className="py-4 text-center text-sm text-muted-foreground">
                      Пока нет звонков с этим клиентом
                    </p>
                  ) : (
                    <div className="flex flex-col gap-1">
                      {clientCalls.map((call) => (
                        <button
                          key={call.id}
                          type="button"
                          onClick={() => navigate(`/calls/${call.id}`)}
                          className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-3 text-left text-sm transition-colors hover:bg-accent/50"
                        >
                          <div className="flex flex-col gap-0.5">
                            <span className="font-medium">Звонок от {call.call_date}</span>
                            <span className="text-xs text-muted-foreground">
                              {call.duration_seconds
                                ? `Длительность ${Math.floor(call.duration_seconds / 60)}:${String(call.duration_seconds % 60).padStart(2, "0")}`
                                : "Длительность неизвестна"}
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge variant={statusVariants[call.status]}>
                              {statusLabels[call.status]}
                            </Badge>
                            <ChevronRight className="size-4 text-slate-400" />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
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
                  <p className="text-2xl font-semibold">
                    {client.latest_analysis &&
                    (client.latest_analysis.budget_min != null ||
                      client.latest_analysis.budget_max != null)
                      ? `₸ ${(client.latest_analysis.budget_min ?? client.latest_analysis.budget_max).toLocaleString("ru-RU")} – ₸ ${(client.latest_analysis.budget_max ?? client.latest_analysis.budget_min).toLocaleString("ru-RU")}`
                      : "Не выявлен"}
                  </p>
                  <p className="text-sm text-muted-foreground">последнее известное значение</p>
                </div>

                <div className="border-t border-slate-100 p-5 sm:border-t-0 sm:border-l">
                  <CardTitle className="mb-2">Боли клиента</CardTitle>
                  {painPoints.length > 0 ? (
                    <ul className="flex flex-col gap-2 text-sm">
                      {painPoints.map((point, index) => (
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

                <div className="border-t border-slate-100 p-5">
                  <CardTitle className="mb-2">Возражения</CardTitle>
                  {objections.length > 0 ? (
                    <ul className="flex flex-col gap-2 text-sm">
                      {objections.map((point, index) => (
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
                  {nextSteps.length > 0 ? (
                    <ul className="flex flex-col gap-2 text-sm">
                      {nextSteps.map((point, index) => (
                        <li key={index} className="flex gap-2">
                          <span className="text-muted-foreground">•</span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">Не определены</p>
                  )}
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
                  {isChatLoading && (
                    <>
                      <Skeleton className="h-10 w-3/4" />
                      <Skeleton className="ml-auto h-10 w-2/3" />
                    </>
                  )}

                  {!isChatLoading && messages.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      Спрашивайте про бюджет, боли, возражения или следующие шаги по этому клиенту.
                    </p>
                  )}

                  {messages.map((message) => (
                    <div
                      key={message.id}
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
                        {message.attachment_url ? (
                          <a
                            href={message.attachment_url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center gap-1.5 underline"
                          >
                            <Paperclip className="size-4 shrink-0" />
                            {message.attachment_name}
                          </a>
                        ) : (
                          message.content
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

                {messages.length === 0 && !isChatLoading && (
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
                <Button type="submit" size="sm" disabled={!noteText.trim() || isSavingNote}>
                  {isSavingNote ? <Loader2 className="size-4 animate-spin" /> : "Сохранить заметку"}
                </Button>
              </div>
            </form>

            {isNotesLoading && (
              <div className="mt-6 flex flex-col gap-3 border-t pt-6">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            )}

            {!isNotesLoading && savedNotes.length === 0 && (
              <p className="mt-6 border-t pt-6 text-center text-sm text-muted-foreground">
                Заметок пока нет
              </p>
            )}

            {!isNotesLoading && savedNotes.length > 0 && (
              <div className="mt-6 flex flex-col gap-3 border-t pt-6">
                {savedNotes.map((note) => {
                  const Icon = note.attachment_url ? getAttachmentIcon(note.attachment_type) : null

                  return (
                    <div key={note.id} className="rounded-md border p-3">
                      <div className="mb-1 flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          {new Date(note.created_at).toLocaleDateString("ru-RU")}
                        </span>
                        {note.attachment_url && (
                          <button
                            type="button"
                            onClick={() =>
                              setAttachmentPreview({
                                name: note.attachment_name,
                                type: note.attachment_type,
                                src: note.attachment_url,
                              })
                            }
                            className="flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-slate-50 hover:text-slate-800"
                          >
                            <Icon className="size-3.5" />
                            {note.attachment_name}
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
            <DialogTitle className="text-center">Отправить в CRM</DialogTitle>
            <DialogDescription className="text-center">
              Выберите подключённую CRM, куда передать карточку клиента.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Button
              variant="outline"
              disabled={isSendingToCrm}
              onClick={() => handleSendToCrm("amocrm")}
            >
              amoCRM
            </Button>
            <Button
              variant="outline"
              disabled={isSendingToCrm}
              onClick={() => handleSendToCrm("bitrix24")}
            >
              Bitrix24
            </Button>
          </div>
          <DialogFooter className="sm:justify-center">
            <DialogClose asChild>
              <Button variant="ghost">Отмена</Button>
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
          {isGeneratingProposal ? (
            <div className="flex min-h-64 items-center justify-center">
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <Textarea
              value={proposalText}
              onChange={(e) => setProposalText(e.target.value)}
              className="min-h-64"
            />
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Закрыть</Button>
            </DialogClose>
            <Button disabled={isGeneratingProposal}>Скачать КП</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addCallDialogOpen} onOpenChange={setAddCallDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Добавить звонок</DialogTitle>
            <DialogDescription>
              Загрузите запись разговора с {client.company_name} — она появится в списке звонков после обработки.
            </DialogDescription>
          </DialogHeader>
          <CallUploadForm
            clientId={client.id}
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
              src={attachmentPreview.src}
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
              <Button asChild>
                <a href={attachmentPreview?.src} download={attachmentPreview?.name}>
                  <Download className="size-4" />
                  Скачать
                </a>
              </Button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </>
  )
}
