import { useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowLeft, UploadCloud, FileAudio, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

export default function Upload() {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  const [fileName, setFileName] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [clientName, setClientName] = useState("")
  const [callDate, setCallDate] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) setFileName(file.name)
  }

  function handleFileSelect(event) {
    const file = event.target.files?.[0]
    if (file) setFileName(file.name)
  }

  function handleSubmit(event) {
    event.preventDefault()
    setIsProcessing(true)
    setTimeout(() => {
      navigate("/calls/1")
    }, 2000)
  }

  return (
    <div className="min-h-screen">
      <header className="flex items-center border-b px-8 py-5">
        <Button variant="outline" size="sm" onClick={() => navigate("/dashboard")}>
          <ArrowLeft className="size-4" />
          Назад
        </Button>
      </header>

      <main className="mx-auto max-w-xl px-6 py-12">
        <h1 className="mb-8 text-center text-2xl font-semibold tracking-tight">
          Загрузить звонок
        </h1>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-12 text-center transition-colors",
              isDragging
                ? "border-primary bg-indigo-50"
                : "border-input hover:bg-accent/50"
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={handleFileSelect}
            />
            {fileName ? (
              <>
                <FileAudio className="size-8 text-muted-foreground" />
                <p className="text-sm font-medium">{fileName}</p>
                <p className="text-xs text-muted-foreground">
                  Нажмите или перетащите, чтобы заменить файл
                </p>
              </>
            ) : (
              <>
                <UploadCloud className="size-8 text-muted-foreground" />
                <p className="text-sm font-medium">
                  Перетащите аудиофайл сюда или нажмите, чтобы выбрать
                </p>
                <p className="text-xs text-muted-foreground">MP3, WAV, M4A</p>
              </>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="clientName">Имя клиента</Label>
            <Input
              id="clientName"
              type="text"
              placeholder="Иван Иванов"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="callDate">Дата звонка</Label>
            <Input
              id="callDate"
              type="date"
              value={callDate}
              onChange={(e) => setCallDate(e.target.value)}
              required
            />
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={isProcessing}>
            {isProcessing ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Обработка звонка...
              </>
            ) : (
              "Начать обработку"
            )}
          </Button>
        </form>
      </main>
    </div>
  )
}
