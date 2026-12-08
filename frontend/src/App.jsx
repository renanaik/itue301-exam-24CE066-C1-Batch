import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AuthProvider from './auth/AuthProvider'
import { useAuth } from './auth/AuthContext'
import { AppShell } from './components/NavBar'
import ProtectedRoute from './components/ProtectedRoute'
import { Loading } from './components/ui'
import { ToastProvider } from './components/ToastProvider'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import BookParcel from './pages/BookParcel'
import MyParcels from './pages/MyParcels'
import './App.css'

const AgentPanel = lazy(() => import('./pages/AgentPanel'))

function Home() {
  const { role } = useAuth()
  return <Navigate replace to={role === 'agent' ? '/agent' : role === 'customer' ? '/dashboard' : '/login'} />
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<ProtectedRoute role="customer" />}>
              <Route element={<AppShell />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/book" element={<BookParcel />} />
                <Route path="/my-parcels" element={<MyParcels />} />
              </Route>
            </Route>
            <Route element={<ProtectedRoute role="agent" />}>
              <Route element={<AppShell />}>
                <Route path="/agent" element={
                  <Suspense fallback={<Loading label="Loading agent workspace…" />}>
                    <AgentPanel />
                  </Suspense>
                } />
              </Route>
            </Route>
            <Route path="*" element={<Home />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
