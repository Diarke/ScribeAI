import { useRef, useState } from "react"
import { format } from "date-fns"
import { ru } from "date-fns/locale"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { UploadCloud, FileAudio, Loader2, CalendarIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { api } from "@/lib/api"

function readAudioDurationSeconds(file) {
  return new Promise((resolve) => {
    const audio = document.createElement("audio")
    audio.preload = "metadata"
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(audio.src)
      resolve(Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0)
    }
    audio.onerror = () => resolve(0)
    audio.src = URL.createObjectURL(file)
  })
}

export default function CallUploadForm({
  onComplete,
  clientId,
  showClientNameField = true,
  submitLabel = "Начать обработку",
}) {
  const fileInputRef = useRef(null)
  const queryClient = useQueryClient()

  const [file, setFile] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [clientName, setClientName] = useState("")
  const [callDate, setCallDate] = useState(undefined)

  const uploadMutation = useMutation({
    mutationFn: (formData) => api.postForm("/calls/upload", formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["clients"] })
    },
  })

  function handleDrop(event) {
    event.preventDefault()
    setIsDragging(false)
    const dropped = event.dataTransfer.files?.[0]
    if (dropped) setFile(dropped)
  }

  function handleFileSelect(event) {
    const selected = event.target.files?.[0]
    if (selected) setFile(selected)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!file || !callDate) return

    try {
      const durationSeconds = await readAudioDurationSeconds(file)

      const formData = new FormData()
      formData.append("audio_file", file)
      formData.append("call_date", format(callDate, "yyyy-MM-dd"))
      formData.append("duration_seconds", String(durationSeconds))
      if (clientId) {
        formData.append("client_id", clientId)
      } else {
        formData.append("client_name", clientName)
      }

      const response = await uploadMutation.mutateAsync(formData)
      onComplete(response)
    } catch {
      // api client already shows a toast
    }
  }

  return (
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
        {file ? (
          <>
            <FileAudio className="size-8 text-muted-foreground" />
            <p className="text-sm font-medium">{file.name}</p>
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

      {showClientNameField && (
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
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="callDate">Дата звонка</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              id="callDate"
              type="button"
              variant="outline"
              className={cn(
                "w-full justify-start text-left font-normal",
                !callDate && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="size-4" />
              {callDate ? format(callDate, "d MMMM yyyy", { locale: ru }) : "Выберите дату"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={callDate}
              onSelect={setCallDate}
              locale={ru}
              disabled={{ after: new Date() }}
              captionLayout="dropdown"
              defaultMonth={callDate}
              startMonth={new Date(new Date().getFullYear() - 5, 0)}
              endMonth={new Date()}
            />
          </PopoverContent>
        </Popover>
      </div>

      <Button
        type="submit"
        size="lg"
        className="w-full"
        disabled={uploadMutation.isPending || !callDate || !file}
      >
        {uploadMutation.isPending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            Загрузка...
          </>
        ) : (
          submitLabel
        )}
      </Button>
    </form>
  )
}
