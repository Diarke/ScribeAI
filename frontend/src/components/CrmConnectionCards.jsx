import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card"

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
              <Button
                className="w-full"
                variant={isConnected ? "outline" : "default"}
                disabled={isConnected}
                onClick={() => onConnect(crm.id)}
              >
                {isConnected ? "Подключено" : "Подключить"}
              </Button>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
