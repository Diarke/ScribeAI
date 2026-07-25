import { useState } from "react"
import { Check, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"
import { api } from "@/lib/api"

export const crmProviders = [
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

export default function CrmConnectionCards({ connected, onConnect }) {
  const [isConnectingAmo, setIsConnectingAmo] = useState(false)
  const [bitrixDialogOpen, setBitrixDialogOpen] = useState(false)
  const [webhookUrl, setWebhookUrl] = useState("")
  const [domain, setDomain] = useState("")
  const [isConnectingBitrix, setIsConnectingBitrix] = useState(false)

  async function handleConnectAmo() {
    setIsConnectingAmo(true)
    try {
      const response = await api.post("/crm/amocrm/connect")
      window.location.href = response.auth_url
    } catch {
      setIsConnectingAmo(false)
    }
  }

  async function handleConnectBitrix(event) {
    event.preventDefault()
    setIsConnectingBitrix(true)
    try {
      await api.post("/crm/bitrix24/connect", { webhook_url: webhookUrl, domain })
      onConnect("bitrix24")
      setBitrixDialogOpen(false)
      setWebhookUrl("")
      setDomain("")
    } catch {
      // api client already shows a toast
    } finally {
      setIsConnectingBitrix(false)
    }
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      {crmProviders.map((crm) => {
        const isConnected = Boolean(connected[crm.id])

        return (
          <Card key={crm.id} className="flex h-full flex-col">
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
            <CardContent className="mt-auto">
              {crm.id === "bitrix24" && !isConnected && bitrixDialogOpen ? (
                <form onSubmit={handleConnectBitrix} className="flex flex-col gap-2">
                  <Label htmlFor="bitrix-domain" className="text-xs">Домен портала</Label>
                  <Input
                    id="bitrix-domain"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    placeholder="company.bitrix24.ru"
                    required
                  />
                  <Label htmlFor="bitrix-webhook" className="text-xs">Webhook URL</Label>
                  <Input
                    id="bitrix-webhook"
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder="https://company.bitrix24.ru/rest/1/xxxx/"
                    required
                  />
                  <Button type="submit" className="mt-2 w-full" disabled={isConnectingBitrix}>
                    {isConnectingBitrix ? <Loader2 className="size-4 animate-spin" /> : "Сохранить"}
                  </Button>
                </form>
              ) : (
                <Button
                  className="w-full"
                  variant={isConnected ? "outline" : "default"}
                  disabled={isConnected || isConnectingAmo}
                  onClick={() =>
                    crm.id === "amocrm" ? handleConnectAmo() : setBitrixDialogOpen(true)
                  }
                >
                  {isConnected ? (
                    "Подключено"
                  ) : crm.id === "amocrm" && isConnectingAmo ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    "Подключить"
                  )}
                </Button>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
