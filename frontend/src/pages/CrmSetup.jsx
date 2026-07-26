import { useNavigate } from "react-router-dom"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import PageHeader from "@/components/PageHeader"
import CrmConnectionCards from "@/components/CrmConnectionCards"
import { api } from "@/lib/api"

export default function CrmSetup() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const crmStatusQuery = useQuery({
    queryKey: ["crm", "status"],
    queryFn: () => api.get("/crm/status"),
    staleTime: 30_000,
  })

  const connected = {}
  ;(crmStatusQuery.data?.connections ?? []).forEach((connection) => {
    connected[connection.provider] = true
  })

  const hasConnected = Object.values(connected).some(Boolean)

  function handleConnect() {
    queryClient.invalidateQueries({ queryKey: ["crm", "status"] })
  }

  return (
    <>
      <PageHeader items={[{ label: "Подключение CRM" }]} />

      <main className="mx-auto w-full max-w-4xl px-6 py-12">
        <h1 className="mb-8 text-center text-2xl font-semibold tracking-tight">
          Подключите вашу CRM
        </h1>

        {crmStatusQuery.isLoading ? (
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
