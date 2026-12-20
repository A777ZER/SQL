
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authAPI } from '../services/api'
import { useAuth } from '../AuthContext'
import { Database, LogIn } from 'lucide-react'

function Login() {
  const navigate = useNavigate()
  const { refreshUser } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      await authAPI.login(email, password)

      // Обновляем информацию о пользователе после входа
      const user = await refreshUser()

      if (!user) {
        throw new Error(
          'Вход выполнен, но не удалось загрузить профиль. Попробуй войти ещё раз.'
        )
      }

      navigate('/')
    } catch (err) {
      setError(err.message || 'Не удалось войти')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-logo">
          <Database size={30} />
          <span>SQL <b>TRAINER</b></span>
        </Link>

        <h1>С возвращением!</h1>

        <p className="auth-description">
          Войди в свой аккаунт и продолжи обучение SQL.
        </p>

        <form onSubmit={handleSubmit}>
          <label>Email</label>

          <input
            type="email"
            placeholder="example@mail.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label>Пароль</label>

          <input
            type="password"
            placeholder="Введи пароль"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />

          {error && (
            <div className="auth-error">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >
            <LogIn size={18} />
            {loading ? 'Входим...' : 'Войти'}
          </button>
        </form>

        <p className="auth-switch">
          Ещё нет аккаунта?{' '}
          <Link to="/register">Зарегистрироваться</Link>
        </p>

        <Link to="/" className="auth-back">
          Вернуться на главную
        </Link>
      </div>
    </div>
  )
}

export default Login
