import { useState } from "react"
import { toast } from "sonner"
import { Bell, Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { useAuth } from "@/lib/AuthContext"

function InviteRow({ invite, onAccept, onDecline, isBusy }) {
  return (
    <div className="flex flex-col gap-2 px-2 py-2 text-sm">
      <p>
        Вас пригласили в команду <span className="font-medium">{invite.team_name}</span>
        <br />
        <span className="text-xs text-muted-foreground">от {invite.invited_by_name}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button size="sm" className="h-7 px-2 text-xs" disabled={isBusy} onClick={() => onAccept(invite)}>
          <Check className="size-3.5" />
          Принять
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-7 px-2 text-xs"
          disabled={isBusy}
          onClick={() => onDecline(invite)}
        >
          <X className="size-3.5" />
          Отклонить
        </Button>
      </div>
    </div>
  )
}

export function useTeamInviteActions() {
  const { acceptInvite, declineInvite } = useAuth()
  const [busyId, setBusyId] = useState(null)

  async function handleAccept(invite) {
    setBusyId(invite.id)
    try {
      await acceptInvite(invite.id)
      toast.success(`Вы присоединились к команде ${invite.team_name}`)
    } catch {
      // api client already shows a toast
    } finally {
      setBusyId(null)
    }
  }

  async function handleDecline(invite) {
    setBusyId(invite.id)
    try {
      await declineInvite(invite.id)
    } catch {
      // api client already shows a toast
    } finally {
      setBusyId(null)
    }
  }

  return { handleAccept, handleDecline, busyId }
}

export function TeamInviteBanner() {
  const { invites } = useAuth()
  const { handleAccept, handleDecline, busyId } = useTeamInviteActions()

  if (invites.length === 0) return null
  const invite = invites[0]

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-indigo-50 px-8 py-3 text-sm">
      <p className="text-slate-700">
        Вас пригласили в команду <span className="font-medium">{invite.team_name}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button size="sm" disabled={busyId === invite.id} onClick={() => handleAccept(invite)}>
          Принять
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={busyId === invite.id}
          onClick={() => handleDecline(invite)}
        >
          Отклонить
        </Button>
      </div>
    </div>
  )
}

export function TeamInviteBell() {
  const { invites } = useAuth()
  const { handleAccept, handleDecline, busyId } = useTeamInviteActions()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Приглашения в команду">
          <Bell className="size-4" />
          {invites.length > 0 && (
            <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-indigo-500 text-[10px] font-medium text-white">
              {invites.length}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuLabel>Приглашения в команду</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {invites.length === 0 ? (
          <p className="px-2 py-3 text-center text-sm text-muted-foreground">Приглашений нет</p>
        ) : (
          invites.map((invite, index) => (
            <div key={invite.id}>
              {index > 0 && <DropdownMenuSeparator />}
              <InviteRow
                invite={invite}
                onAccept={handleAccept}
                onDecline={handleDecline}
                isBusy={busyId === invite.id}
              />
            </div>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
