import { useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Loader2, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import PageHeader from "@/components/PageHeader"
import { cn } from "@/lib/utils"
import { api } from "@/lib/api"
import useCallStatusPolling from "@/hooks/useCallStatusPolling"
import useCallAudioUrl from "@/hooks/useCallAudioUrl"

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

export default function CallDetail() {
  const { id } = useParams()
  const queryClient = useQueryClient()
  const [activeLine, setActiveLine] = useState(null)

  const callQuery = useQuery({
    queryKey: ["call", id],
    queryFn: () => api.get(`/calls/${id}`),
    staleTime: 0,
  })

  const call = callQuery.data
  const isPolling = call ? call.status === "processing" || call.status === "pending" : false

  const { status: polledStatus, errorMessage: polledError } = useCallStatusPolling(id, {
    enabled: isPolling,
  })

  const { audioUrl, failed: audioFailed } = useCallAudioUrl(id, { enabled: Boolean(call) })

  const clientQuery = useQuery({
    queryKey: ["client", call?.client_id],
    queryFn: () => api.get(`/clients/${call.client_id}`),
    staleTime: 30_000,
    enabled: Boolean(call?.client_id),
  })

  useEffect(() => {
    if (!polledStatus || polledStatus === "processing" || polledStatus === "pending") return
    queryClient.invalidateQueries({ queryKey: ["call", id] })
    if (call?.client_id) {
      queryClient.invalidateQueries({ queryKey: ["client", call.client_id] })
    }
  }, [polledStatus, id, call?.client_id, queryClient])

  if (callQuery.isLoading || clientQuery.isLoading) {
    return (
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-8">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </main>
    )
  }

  const client = clientQuery.data

  if (!call || !client) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
        <h1 className="text-2xl font-semibold">Звонок не найден</h1>
      </div>
    )
  }

  const effectiveStatus = polledStatus ?? call.status
  const effectiveError = polledError ?? call.error_message
  const segments = call.transcript_segments ?? []

  return (
    <>
      <PageHeader
        items={[
          { label: "Звонки", to: "/dashboard" },
          { label: client.company_name, to: `/clients/${client.id}` },
          { label: `Звонок от ${call.call_date}` },
        ]}
      />

      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-8">
        <Card>
          <CardContent>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Звонок от {call.call_date} · {client.company_name}
              </p>
              <Badge variant={statusVariants[effectiveStatus]}>
                {statusLabels[effectiveStatus]}
              </Badge>
            </div>
            {isPolling && (
              <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                Звонок обрабатывается, обновим страницу автоматически...
              </div>
            )}
            {effectiveStatus === "error" && effectiveError && (
              <p className="mb-3 text-sm text-rose-600">{effectiveError}</p>
            )}
            {audioUrl ? (
              <audio controls className="w-full">
                <source src={audioUrl} type="audio/mpeg" />
                Ваш браузер не поддерживает аудио.
              </audio>
            ) : audioFailed ? (
              <p className="text-sm text-rose-600">
                Не удалось загрузить аудио. Попробуйте обновить страницу.
              </p>
            ) : (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" />
                Загрузка аудио...
              </div>
            )}
          </CardContent>
        </Card>

        {call.analysis && (
          <Card className="border-indigo-100 bg-indigo-50/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-indigo-700">
                <Sparkles className="size-4" />
                Краткий анализ
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm text-slate-700">
              <p>
                Бюджет:{" "}
                {call.analysis.budget_min != null || call.analysis.budget_max != null
                  ? `₸ ${(call.analysis.budget_min ?? call.analysis.budget_max).toLocaleString("ru-RU")} – ₸ ${(call.analysis.budget_max ?? call.analysis.budget_min).toLocaleString("ru-RU")}`
                  : "не выявлен"}
              </p>
              {call.analysis.pain_points.length > 0 && (
                <p>Боли: {call.analysis.pain_points.join("; ")}</p>
              )}
              {call.analysis.objections.length > 0 && (
                <p>Возражения: {call.analysis.objections.join("; ")}</p>
              )}
              {call.analysis.next_steps.length > 0 && (
                <p>Следующие шаги: {call.analysis.next_steps.join("; ")}</p>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Транскрипт</CardTitle>
          </CardHeader>
          <CardContent>
            {segments.length > 0 ? (
              <div className="flex flex-col gap-1">
                {segments.map((line, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => setActiveLine(index)}
                    className={cn(
                      "flex w-full gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors",
                      activeLine === index ? "bg-indigo-50" : "hover:bg-accent/50"
                    )}
                  >
                    <span className="shrink-0 pt-0.5 text-xs tabular-nums text-muted-foreground">
                      {Math.floor(line.start / 60)}:{String(Math.floor(line.start % 60)).padStart(2, "0")}
                    </span>
                    <span className="flex-1">
                      {line.speaker && (
                        <span className="mr-2 font-medium text-primary">{line.speaker}:</span>
                      )}
                      {line.text}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                {effectiveStatus === "error"
                  ? "Не удалось получить транскрипт из-за ошибки обработки."
                  : "Транскрипт пока недоступен — звонок ещё обрабатывается."}
              </p>
            )}
          </CardContent>
        </Card>
      </main>
    </>
  )
}
