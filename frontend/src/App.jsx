import { Routes, Route } from "react-router-dom"
import Landing from "@/pages/Landing"
import Login from "@/pages/Login"
import Register from "@/pages/Register"
import Dashboard from "@/pages/Dashboard"
import CrmSetup from "@/pages/CrmSetup"
import Upload from "@/pages/Upload"
import ClientDetail from "@/pages/ClientDetail"
import CallDetail from "@/pages/CallDetail"
import Profile from "@/pages/Profile"
import Analytics from "@/pages/Analytics"
import Settings from "@/pages/Settings"
import AppLayout from "@/components/AppLayout"
import RequireAuth from "@/components/RequireAuth"
import { Toaster } from "@/components/ui/sonner"

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/crm-setup" element={<CrmSetup />} />
          <Route path="/upload" element={<Upload />} />
          <Route path="/clients/:id" element={<ClientDetail />} />
          <Route path="/calls/:id" element={<CallDetail />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
      <Toaster />
    </>
  )
}

export default App
