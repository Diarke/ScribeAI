import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import PageHeader from "@/components/PageHeader"
import CrmConnectionCards from "@/components/CrmConnectionCards"
import { api } from "@/lib/api"

export default function CrmSetup() {
  const navigate = useNavigate()
  const [connected, setConnected] = useState({})
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    api
      .get("/crm/status")
      .then((data) => {
        if (cancelled) return
        const map = {}
        data.connections.forEach((connection) => {
          map[connection.provider] = true
        })
        setConnected(map)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const hasConnected = Object.values(connected).some(Boolean)

  function handleConnect(id) {
    setConnected((prev) => ({ ...prev, [id]: true }))
  }

  return (
    <>
      <PageHeader items={[{ label: "Подключение CRM" }]} />

      <main className="mx-auto w-full max-w-4xl px-6 py-12">
        <h1 className="mb-8 text-center text-2xl font-semibold tracking-tight">
          Подключите вашу CRM
        </h1>

        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2">
            <Skeleton className="h-56 w-full" />
            <Skeleton className="h-56 w-full" />
          </div>
        ) : (
          <CrmConnectionCards connected={connected} onConnect={handleConnect} />
        )}

        <Button
          size="lg"
          className="mt-10 w-full"
          disabled={!hasConnected}
          onClick={() => navigate("/dashboard")}
        >
          Продолжить
        </Button>
      </main>
    </>
  )
}
