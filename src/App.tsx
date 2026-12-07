import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import { WorkspacesPage } from '@/pages/WorkspacesPage'
import { WorkspaceDetailPage } from '@/pages/WorkspaceDetailPage'
import { MatterDashboardPage } from '@/pages/MatterDashboardPage'
import { MatterDashboardPreviewPage } from '@/pages/MatterDashboardPreviewPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { PlaybooksPage } from '@/pages/PlaybooksPage'
import { MatterFieldsPage } from '@/pages/MatterFieldsPage'
import { LoginPage } from '@/pages/LoginPage'
import { useAppSession } from '@/hooks/useAppAuth'
import { Skeleton } from '@/components/ui/skeleton'

/** No app chrome (sidebar/header) -- a standalone, full-screen showcase of just the dashboard's own UI, opened in a new tab. */
const CHROMELESS_PATTERN = /^\/workspaces\/[^/]+\/dashboard\/preview$/

function App() {
  const { data: session, isPending } = useAppSession()
  const location = useLocation()

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Skeleton className="h-8 w-32" />
      </div>
    )
  }

  if (!session) {
    return <LoginPage />
  }

  const routes = (
    <Routes>
      <Route path="/" element={<Navigate to="/workspaces" replace />} />
      <Route path="/workspaces" element={<WorkspacesPage />} />
      <Route path="/workspaces/:id" element={<WorkspaceDetailPage />} />
      <Route path="/workspaces/:id/dashboard" element={<MatterDashboardPage />} />
      <Route path="/workspaces/:id/dashboard/preview" element={<MatterDashboardPreviewPage />} />
      <Route path="/playbooks" element={<PlaybooksPage />} />
      <Route path="/matter-fields" element={<MatterFieldsPage />} />
      <Route path="/settings" element={<SettingsPage />} />
    </Routes>
  )

  return CHROMELESS_PATTERN.test(location.pathname) ? routes : <AppShell>{routes}</AppShell>
}

export default App
