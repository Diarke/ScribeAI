import { Outlet } from "react-router-dom"
import DashboardSidebar from "@/components/DashboardSidebar"
import { TeamInviteBanner } from "@/components/TeamInvites"

export default function AppLayout() {
  return (
    <div className="flex h-screen overflow-hidden">
      <DashboardSidebar />
      <div className="flex flex-1 flex-col overflow-y-auto">
        <TeamInviteBanner />
        <Outlet />
      </div>
    </div>
  )
}
