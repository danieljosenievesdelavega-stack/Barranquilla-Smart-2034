import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { Loading } from './components/Feedback'
import { RequireAuth, RequireStaff } from './components/Guards'
import { Layout } from './components/Layout'
import { LoginPage } from './pages/LoginPage'
import { MapPage } from './pages/MapPage'
import { MyReportsPage } from './pages/MyReportsPage'
import { NewReportPage } from './pages/NewReportPage'
import { ReportDetail } from './pages/ReportDetail'
import { NotFoundPage, PrivacyPage } from './pages/StaticPages'

// Páginas pesadas (gráficos y panel) se cargan solo cuando se visitan
const StatsPage = lazy(() => import('./pages/StatsPage').then((m) => ({ default: m.StatsPage })))
const StaffPanel = lazy(() => import('./pages/StaffPanel').then((m) => ({ default: m.StaffPanel })))

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
    <Routes>
      <Route element={<Layout />}>
        {/* Públicas: no piden cuenta */}
        <Route index element={<MapPage />} />
        <Route path="reportes/:id" element={<ReportDetail />} />
        <Route path="indicadores" element={<StatsPage />} />
        <Route path="ingresar" element={<LoginPage />} />
        <Route path="privacidad" element={<PrivacyPage />} />
        {/* Con cuenta */}
        <Route
          path="reportar"
          element={
            <RequireAuth>
              <NewReportPage />
            </RequireAuth>
          }
        />
        <Route
          path="mis-reportes"
          element={
            <RequireAuth>
              <MyReportsPage />
            </RequireAuth>
          }
        />
        {/* Solo funcionarios */}
        <Route
          path="panel"
          element={
            <RequireStaff>
              <StaffPanel />
            </RequireStaff>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
    </Suspense>
  )
}
