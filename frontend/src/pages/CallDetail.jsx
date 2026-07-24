import { useState } from "react"
import { useParams } from "react-router-dom"
import { Sparkles } from "lucide-react"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card"
import PageHeader from "@/components/PageHeader"
import { cn } from "@/lib/utils"
import { getCallById, getClientById } from "@/data/mockData"

export default function CallDetail() {
  const { id } = useParams()
  const [activeLine, setActiveLine] = useState(null)

  const call = getCallById(id)
  const client = call ? getClientById(call.clientId) : null

  if (!call || !client) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
        <h1 className="text-2xl font-semibold">Звонок не найден</h1>
      </div>
    )
  }

  return (
    <>
      <PageHeader
        items={[
          { label: "Звонки", to: "/dashboard" },
          { label: client.name, to: `/clients/${client.id}` },
          { label: `Звонок от ${call.date}` },
        ]}
      />

      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-8">
        <Card>
          <CardContent>
            <p className="mb-3 text-sm text-muted-foreground">
              Звонок от {call.date} · {client.name}
            </p>
            <audio controls className="w-full">
              <source src="" type="audio/mpeg" />
              Ваш браузер не поддерживает аудио.
            </audio>
          </CardContent>
        </Card>

        {call.summary && (
          <Card className="border-indigo-100 bg-indigo-50/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-indigo-700">
                <Sparkles className="size-4" />
                Краткий анализ
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-700">{call.summary}</p>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Транскрипт</CardTitle>
          </CardHeader>
          <CardContent>
            {call.transcript.length > 0 ? (
              <div className="flex flex-col gap-1">
                {call.transcript.map((line, index) => (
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
            ) : (
              <p className="text-sm text-muted-foreground">
                Транскрипт пока недоступен — звонок ещё обрабатывается.
              </p>
            )}
          </CardContent>
        </Card>
      </main>
    </>
  )
}
