import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function ProtectedRoute({ role }) {
  const { token, role: currentRole } = useAuth()
  if (!token) return <Navigate to="/login" replace />
  if (currentRole !== role) return <Navigate to="/" replace />
  return <Outlet />
}
