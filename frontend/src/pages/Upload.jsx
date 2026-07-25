import { useNavigate } from "react-router-dom"
import PageHeader from "@/components/PageHeader"
import CallUploadForm from "@/components/CallUploadForm"

export default function Upload() {
  const navigate = useNavigate()

  function handleComplete(call) {
    navigate(`/calls/${call.id}`)
  }

  return (
    <>
      <PageHeader
        items={[
          { label: "Звонки", to: "/dashboard" },
          { label: "Загрузить звонок" },
        ]}
      />

      <main className="mx-auto max-w-xl px-6 py-12">
        <h1 className="mb-8 text-center text-2xl font-semibold tracking-tight">
          Загрузить звонок
        </h1>

        <CallUploadForm onComplete={handleComplete} />
      </main>
    </>
  )
}
