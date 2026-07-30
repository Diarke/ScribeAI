import { useEffect, useRef, useState } from "react"
import { api } from "@/lib/api"

const POLL_INTERVAL_MS = 3000
const MAX_ATTEMPTS = 20

export default function useCallAudioUrl(callId, { enabled = true } = {}) {
  const [audioUrl, setAudioUrl] = useState(null)
  const [failed, setFailed] = useState(false)
  const timeoutRef = useRef(null)

  useEffect(() => {
    if (!callId || !enabled) return

    let cancelled = false
    let attempt = 0
    setAudioUrl(null)
    setFailed(false)

    async function poll() {
      attempt += 1
      try {
        const data = await api.get(`/calls/${callId}/audio-url`, { silent: true })
        if (cancelled) return
        setAudioUrl(data.audio_url)
      } catch (error) {
        if (cancelled) return
        // 503 audio_not_ready is expected transiently — Supabase Storage
        // occasionally lags a few seconds/minutes behind after upload, so
        // keep retrying instead of surfacing an error immediately.
        if (error.status === 503 && attempt < MAX_ATTEMPTS) {
          timeoutRef.current = setTimeout(poll, POLL_INTERVAL_MS)
          return
        }
        setFailed(true)
      }
    }

    poll()

    return () => {
      cancelled = true
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [callId, enabled])

  return { audioUrl, failed }
}
