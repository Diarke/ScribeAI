import { useEffect, useRef, useState } from "react"
import { api } from "@/lib/api"

const POLL_INTERVAL_MS = 2500

export default function useCallStatusPolling(callId, { enabled = true } = {}) {
  const [status, setStatus] = useState(null)
  const [errorMessage, setErrorMessage] = useState(null)
  const timeoutRef = useRef(null)

  useEffect(() => {
    if (!callId || !enabled) return

    let cancelled = false

    async function poll() {
      try {
        const data = await api.get(`/calls/${callId}/status`)
        if (cancelled) return
        setStatus(data.status)
        setErrorMessage(data.error_message)

        if (data.status === "processing" || data.status === "pending") {
          timeoutRef.current = setTimeout(poll, POLL_INTERVAL_MS)
        }
      } catch {
        // api client already surfaces a toast; stop polling on failure
      }
    }

    poll()

    return () => {
      cancelled = true
      if (timeoutRef.current) clearTimeout(timeoutRef.current)
    }
  }, [callId, enabled])

  return { status, errorMessage }
}
