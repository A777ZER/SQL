
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../AuthContext'

function ProtectedRoute() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h2>Проверяем авторизацию...</h2>
          <p className="auth-description">
            Пожалуйста, подожди немного.
          </p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

export default ProtectedRoute
