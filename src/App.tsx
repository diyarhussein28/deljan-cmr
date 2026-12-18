import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router'
import { Toaster } from 'sonner'
import { AuthGate } from './auth/AuthGate'
import { AuthProvider } from './auth/AuthProvider'
import { LockProvider } from './auth/lock'
import { SearchProvider } from './components/CommandPalette'
import { Layout } from './components/Layout'
import { QuickAddProvider } from './components/QuickAdd'
import { ConfirmProvider } from './components/ui/confirm'
import { queryClient } from './data/queryClient'
import { ClientPage } from './pages/ClientPage'
import { ClientsPage } from './pages/ClientsPage'
import { ContractPage } from './pages/ContractPage'
import { ContractsPage } from './pages/ContractsPage'
import { DashboardPage } from './pages/DashboardPage'
import { FollowUpsPage } from './pages/FollowUpsPage'
import { FoldersPage } from './pages/FoldersPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PrintPage } from './pages/PrintPage'
import { SettingsPage } from './pages/SettingsPage'

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LockProvider>
          <ConfirmProvider>
            <BrowserRouter>
              <AuthGate>
                <QuickAddProvider>
                  <SearchProvider>
                    <Routes>
                      <Route path="druck" element={<PrintPage />} />
                      <Route element={<Layout />}>
                        <Route index element={<DashboardPage />} />
                        <Route path="ordner" element={<FoldersPage />} />
                        <Route path="vertraege" element={<ContractsPage />} />
                        <Route path="vertraege/:id" element={<ContractPage />} />
                        <Route path="kunden" element={<ClientsPage />} />
                        <Route path="kunden/:id" element={<ClientPage />} />
                        <Route path="wiedervorlagen" element={<FollowUpsPage />} />
                        <Route path="einstellungen" element={<SettingsPage />} />
                        <Route path="*" element={<NotFoundPage />} />
                      </Route>
                    </Routes>
                  </SearchProvider>
                </QuickAddProvider>
              </AuthGate>
            </BrowserRouter>
          </ConfirmProvider>
        </LockProvider>
      </AuthProvider>
      <Toaster position="top-center" richColors closeButton toastOptions={{ className: 'font-sans' }} />
    </QueryClientProvider>
  )
}
