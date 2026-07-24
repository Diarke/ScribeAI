import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import PageHeader from "@/components/PageHeader"
import CrmConnectionCards from "@/components/CrmConnectionCards"

export default function CrmSetup() {
  const navigate = useNavigate()
  const [connected, setConnected] = useState({})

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

        <CrmConnectionCards connected={connected} onConnect={handleConnect} />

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
