import { Suspense, lazy, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { PageLoader } from '../components/ui/PageLoader'
import { ErrorBoundary } from '../components/ui/ErrorBoundary'
import { LandingPage } from '../pages/LandingPage'
import { HubLayout } from '../layouts/HubLayout'
import { ConnectLayout } from '../layouts/ConnectLayout'
import { AuthLayout } from '../layouts/AuthLayout'
import { LoginPage } from '../pages/LoginPage'
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage'
import { ResetPasswordPage } from '../pages/ResetPasswordPage'
import { RequestAccessPage } from '../pages/RequestAccessPage'
import { ApplicationHubPage } from '../pages/ApplicationHubPage'
import { GridLayout } from '../layouts/GridLayout'
import { SettingsPage } from '../pages/SettingsPage'
import { ThemesPage } from '../pages/ThemesPage'
import { ProfilePage } from '../pages/ProfilePage'
import { ProtectedRoute } from './ProtectedRoute'
import { ModuleAccessRoute } from './ModuleAccessRoute'
import { PermissionRoute } from './PermissionRoute'
import { ArchiveAccessRoute } from './ArchiveAccessRoute'
import { AdminRoute } from './AdminRoute'
import { HubUsersPage } from '../pages/hub/HubUsersPage'
import { HubArchivePage } from '../pages/hub/HubArchivePage'
import { AccessDeniedPage } from '../pages/AccessDeniedPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { SafeLayout } from '../components/safe/SafeLayout'
import { prefetchCampusMap3DAssets } from '../utils/campusMapAssets'
import {
  preloadGridMapPage,
  preloadLocationPage,
  preloadSpreadsheetPage,
} from '../utils/preloadAssets'

const GridTicketsPage = lazy(() => import('../pages/grid/GridTicketsPage').then((mod) => ({ default: mod.GridTicketsPage })))
const GridTicketControlPage = lazy(() => import('../pages/grid/GridTicketControlPage').then((mod) => ({ default: mod.GridTicketControlPage })))
const GridTasksPage = lazy(() => import('../pages/grid/GridTasksPage').then((mod) => ({ default: mod.GridTasksPage })))
const GridReportsPage = lazy(() => import('../pages/grid/GridReportsPage').then((mod) => ({ default: mod.GridReportsPage })))
const GridInventoryPage = lazy(() => import('../pages/grid/GridInventoryPage').then((mod) => ({ default: mod.GridInventoryPage })))
const GridUsersPage = lazy(() => import('../pages/grid/GridUsersPage').then((mod) => ({ default: mod.GridUsersPage })))
const PeoplePage = lazy(() => import('../pages/connect/PeoplePage').then((mod) => ({ default: mod.PeoplePage })))
const StudentsPage = lazy(() => import('../pages/connect/StudentsPage').then((mod) => ({ default: mod.StudentsPage })))
const TeachersPage = lazy(() => import('../pages/connect/TeachersPage').then((mod) => ({ default: mod.TeachersPage })))
const ClassesPage = lazy(() => import('../pages/connect/ClassesPage').then((mod) => ({ default: mod.ClassesPage })))
const CoursesPage = lazy(() => import('../pages/connect/CoursesPage').then((mod) => ({ default: mod.CoursesPage })))
const AttendancePage = lazy(() => import('../pages/connect/AttendancePage').then((mod) => ({ default: mod.AttendancePage })))
const CalendarPage = lazy(() => import('../pages/connect/CalendarPage').then((mod) => ({ default: mod.CalendarPage })))
const AttendanceManagePage = lazy(() => import('../pages/connect/AttendanceManagePage').then((mod) => ({ default: mod.AttendanceManagePage })))
const ConnectReportsPage = lazy(() => import('../pages/connect/ConnectReportsPage').then((mod) => ({ default: mod.ConnectReportsPage })))
const ContractsPage = lazy(() => import('../pages/connect/ContractsPage').then((mod) => ({ default: mod.ContractsPage })))
const SalaryPage = lazy(() => import('../pages/connect/SalaryPage').then((mod) => ({ default: mod.SalaryPage })))
const GridDashboardPage = lazy(() => import('../pages/grid/GridDashboardPage').then((mod) => ({ default: mod.GridDashboardPage })))
const ConnectOverviewPage = lazy(() => import('../pages/connect/ConnectOverviewPage').then((mod) => ({ default: mod.ConnectOverviewPage })))
const SafeDashboardPage = lazy(() => import('../pages/safe/SafeDashboardPage').then((mod) => ({ default: mod.SafeDashboardPage })))
const SafeStudentsPage = lazy(() => import('../pages/safe/SafeStudentsPage').then((mod) => ({ default: mod.SafeStudentsPage })))
const SafeAuthorizationsPage = lazy(() => import('../pages/safe/SafeAuthorizationsPage').then((mod) => ({ default: mod.SafeAuthorizationsPage })))
const SafeAuthorizationDetailPage = lazy(() => import('../pages/safe/SafeAuthorizationDetailPage').then((mod) => ({ default: mod.SafeAuthorizationDetailPage })))
const SafeApprovalsPage = lazy(() => import('../pages/safe/SafeApprovalsPage').then((mod) => ({ default: mod.SafeApprovalsPage })))
const SafePortariaPage = lazy(() => import('../pages/safe/SafePortariaPage').then((mod) => ({ default: mod.SafePortariaPage })))

/** Suspense stays until page chunk AND campus map/Three assets are warm. */
const LocationPage = lazy(async () => {
  const [mod] = await Promise.all([preloadLocationPage(), prefetchCampusMap3DAssets()])
  return { default: mod.LocationPage }
})
const GridTaskMapPage = lazy(async () => {
  const [mod] = await Promise.all([preloadGridMapPage(), prefetchCampusMap3DAssets()])
  return { default: mod.GridTaskMapPage }
})
const SpreadsheetHubPage = lazy(async () => {
  const mod = await preloadSpreadsheetPage()
  return { default: mod.SpreadsheetHubPage }
})

function LazyPage({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageLoader />}>{children}</Suspense>
    </ErrorBoundary>
  )
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/recuperar-senha" element={<ForgotPasswordPage />} />
        <Route path="/redefinir-senha" element={<ResetPasswordPage />} />
        <Route path="/solicitar-acesso" element={<RequestAccessPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<HubLayout />}>
          <Route path="/hub" element={<ApplicationHubPage />} />
          <Route element={<ArchiveAccessRoute />}>
            <Route path="/hub/arquivo" element={<HubArchivePage />} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/hub/usuarios" element={<HubUsersPage />} />
          </Route>
          <Route path="/configuracoes" element={<SettingsPage />} />
          <Route path="/temas" element={<ThemesPage />} />
          <Route path="/perfil" element={<ProfilePage />} />
          <Route path="/acesso-negado" element={<AccessDeniedPage />} />
        </Route>

        <Route element={<ModuleAccessRoute module="grid" />}>
        <Route element={<PermissionRoute module="grid" />}>
        <Route element={<GridLayout />}>
          <Route path="/grid" element={<LazyPage><GridDashboardPage /></LazyPage>} />
          <Route path="/grid/chamados" element={<LazyPage><GridTicketsPage /></LazyPage>} />
          <Route path="/grid/controle" element={<LazyPage><GridTicketControlPage /></LazyPage>} />
          <Route path="/grid/tarefas" element={<LazyPage><GridTasksPage /></LazyPage>} />
          <Route path="/grid/relatorios" element={<LazyPage><GridReportsPage /></LazyPage>} />
          <Route path="/grid/estoque" element={<LazyPage><GridInventoryPage /></LazyPage>} />
          <Route path="/grid/mapa" element={<LazyPage><GridTaskMapPage /></LazyPage>} />
          <Route path="/grid/usuarios" element={<LazyPage><GridUsersPage /></LazyPage>} />
          <Route path="/grid/planilhas" element={<LazyPage><SpreadsheetHubPage module="grid" /></LazyPage>} />
        </Route>
        </Route>
        </Route>

        <Route element={<ModuleAccessRoute module="connect" />}>
        <Route element={<PermissionRoute module="connect" />}>
        <Route element={<ConnectLayout />}>
          <Route path="/connect" element={<LazyPage><ConnectOverviewPage /></LazyPage>} />
          <Route path="/connect/pessoas" element={<LazyPage><PeoplePage /></LazyPage>} />
          <Route path="/connect/alunos" element={<LazyPage><StudentsPage /></LazyPage>} />
          <Route path="/connect/professores" element={<LazyPage><TeachersPage /></LazyPage>} />
          <Route path="/connect/turmas" element={<LazyPage><ClassesPage /></LazyPage>} />
          <Route path="/connect/cursos" element={<LazyPage><CoursesPage /></LazyPage>} />
          <Route path="/connect/calendario" element={<LazyPage><CalendarPage /></LazyPage>} />
          <Route path="/connect/frequencia" element={<LazyPage><AttendancePage /></LazyPage>} />
          <Route path="/connect/gerenciar-frequencia" element={<LazyPage><AttendanceManagePage /></LazyPage>} />
          <Route path="/connect/relatorio" element={<LazyPage><ConnectReportsPage /></LazyPage>} />
          <Route path="/connect/localizacao" element={<LazyPage><LocationPage /></LazyPage>} />
          <Route path="/connect/contratos/alunos" element={<LazyPage><ContractsPage /></LazyPage>} />
          <Route path="/connect/salario" element={<LazyPage><SalaryPage /></LazyPage>} />
          <Route path="/connect/planilhas" element={<LazyPage><SpreadsheetHubPage module="connect" /></LazyPage>} />
        </Route>
        </Route>
        </Route>

        <Route element={<ModuleAccessRoute module="safe" />}>
        <Route element={<PermissionRoute module="safe" />}>
        <Route element={<SafeLayout />}>
          <Route path="/safe" element={<LazyPage><SafeDashboardPage /></LazyPage>} />
          <Route path="/safe/alunos" element={<LazyPage><SafeStudentsPage /></LazyPage>} />
          <Route path="/safe/autorizacoes" element={<LazyPage><SafeAuthorizationsPage /></LazyPage>} />
          <Route path="/safe/autorizacoes/:id" element={<LazyPage><SafeAuthorizationDetailPage /></LazyPage>} />
          <Route path="/safe/aprovacoes" element={<LazyPage><SafeApprovalsPage /></LazyPage>} />
          <Route path="/safe/portaria" element={<LazyPage><SafePortariaPage /></LazyPage>} />
        </Route>
        </Route>
        </Route>
      </Route>

      <Route path="/" element={<LandingPage />} />
      <Route path="/dashboard" element={<Navigate to="/hub" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}
