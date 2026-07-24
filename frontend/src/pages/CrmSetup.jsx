import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowLeft, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"

const crms = [
  {
    id: "amocrm",
    name: "amoCRM",
    description: "Подключите amoCRM, чтобы автоматически создавать сделки и заполнять карточки клиентов данными из звонков.",
  },
  {
    id: "bitrix24",
    name: "Bitrix24",
    description: "Подключите Bitrix24, чтобы автоматически создавать лиды и заполнять карточки клиентов данными из звонков.",
  },
]

export default function CrmSetup() {
  const navigate = useNavigate()
  const [connected, setConnected] = useState({})

  const hasConnected = Object.values(connected).some(Boolean)

  function handleConnect(id) {
    setConnected((prev) => ({ ...prev, [id]: true }))
  }

  return (
    <div className="min-h-screen">
      <header className="flex items-center border-b px-8 py-5">
        <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="size-4" />
          Назад
        </Button>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="mb-8 text-center text-2xl font-semibold tracking-tight">
          Подключите вашу CRM
        </h1>

        <div className="grid gap-6 sm:grid-cols-2">
          {crms.map((crm) => {
            const isConnected = Boolean(connected[crm.id])

            return (
              <Card key={crm.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{crm.name}</CardTitle>
                    {isConnected && (
                      <Badge variant="success">
                        <Check className="size-3" />
                        Подключено
                      </Badge>
                    )}
                  </div>
                  <CardDescription>{crm.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button
                    className="w-full"
                    variant={isConnected ? "outline" : "default"}
                    disabled={isConnected}
                    onClick={() => handleConnect(crm.id)}
                  >
                    {isConnected ? "Подключено" : "Подключить"}
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>

        <Button
          size="lg"
          className="mt-10 w-full"
          disabled={!hasConnected}
          onClick={() => navigate("/dashboard")}
        >
          Продолжить
        </Button>
      </main>
    </div>
  )
}
