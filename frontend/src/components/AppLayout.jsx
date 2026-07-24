import { Outlet } from "react-router-dom"
import DashboardSidebar from "@/components/DashboardSidebar"

export default function AppLayout() {
  return (
    <div className="flex h-screen overflow-hidden">
      <DashboardSidebar />
      <div className="flex flex-1 flex-col overflow-y-auto">
        <Outlet />
      </div>
    </div>
  )
}
