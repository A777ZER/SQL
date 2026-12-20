
import {
  User,
  Mail,
  ShieldCheck,
  CalendarDays,
  BookOpen,
  Trophy,
  Clock,
  LogOut,
  ArrowLeft,
  Database
} from 'lucide-react'

import { useNavigate, Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { progressAPI, studyTimeAPI } from '../services/api'
import { useAuth } from '../AuthContext'

function Profile() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()

  const [progress, setProgress] = useState(null)
  const [progressLoading, setProgressLoading] = useState(true)
  const [studySeconds, setStudySeconds] = useState(0)

  // Загрузка статистики обучения
  useEffect(() => {
    async function loadProgress() {
      try {
        const data = await progressAPI.get()
        setProgress(data)
      } catch (error) {
        console.error('Ошибка загрузки статистики:', error)
      } finally {
        setProgressLoading(false)
      }
    }

    loadProgress()
  }, [])

  // Загрузка времени обучения
  useEffect(() => {
    async function loadStudyTime() {
      try {
        const data = await studyTimeAPI.get()
        setStudySeconds(data.total_seconds ?? 0)
      } catch (error) {
        console.error('Ошибка загрузки времени обучения:', error)
      }
    }

    if (user) {
      loadStudyTime()
    }
  }, [user])

  // Выход из аккаунта
  async function handleLogout() {
    try {
      await logout()
      navigate('/login')
    } catch (error) {
      console.error('Ошибка выхода:', error)
    }
  }

  if (loading) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <h2>Загрузка профиля...</h2>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  const registrationDate = user.created_at
    ? new Date(user.created_at).toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      })
    : 'Не указана'

  return (
    <div className="profile-page">

      <header className="profile-topbar">
        <Link to="/" className="profile-logo">
          <Database size={27} />
          <span>SQL <b>TRAINER</b></span>
        </Link>

        <button
          className="logout-button"
          onClick={handleLogout}
        >
          <LogOut size={17} />
          Выйти
        </button>
      </header>

      <main className="profile-container">

        <Link to="/" className="profile-back">
          <ArrowLeft size={17} />
          Вернуться на главную
        </Link>

        <div className="profile-heading">
          <div className="profile-eyebrow">
            ЛИЧНЫЙ КАБИНЕТ
          </div>

          <h1>Мой профиль</h1>

          <p>
            Здесь находится информация о твоём аккаунте и обучении.
          </p>
        </div>

        <section className="profile-user-card">

          <div className="profile-avatar">
            {user.email ? user.email[0].toUpperCase() : 'U'}
          </div>

          <div className="profile-user-info">
            <h2>{user.email}</h2>

            <span className="profile-role">
              <User size={15} />
              {user.role === 'admin' ? 'Администратор' : 'Студент'}
            </span>
          </div>

          <div className="profile-status">
            <span className="status-dot"></span>
            {user.is_active ? 'Аккаунт активен' : 'Аккаунт неактивен'}
          </div>

        </section>

        <div className="profile-section-title">
          <h2>Информация об аккаунте</h2>
        </div>

        <section className="profile-info-grid">

          <div className="profile-info-card">
            <div className="profile-info-icon">
              <Mail size={21} />
            </div>

            <div>
              <span>Email</span>
              <h3>{user.email}</h3>
            </div>
          </div>

          <div className="profile-info-card">
            <div className="profile-info-icon">
              <ShieldCheck size={21} />
            </div>

            <div>
              <span>Роль</span>
              <h3>
                {user.role === 'admin' ? 'Администратор' : 'Студент'}
              </h3>
            </div>
          </div>

          <div className="profile-info-card">
            <div className="profile-info-icon">
              <CalendarDays size={21} />
            </div>

            <div>
              <span>Дата регистрации</span>
              <h3>{registrationDate}</h3>
            </div>
          </div>

          <div className="profile-info-card">
            <div className="profile-info-icon">
              <User size={21} />
            </div>

            <div>
              <span>ID пользователя</span>
              <h3>#{user.id}</h3>
            </div>
          </div>

        </section>

        <div className="profile-section-title profile-stats-heading">
          <div>
            <span className="profile-stats-eyebrow">
              ТВОИ ДОСТИЖЕНИЯ
            </span>
            <h2>Моя статистика</h2>
            <p>Следи за своими успехами и развитием в SQL</p>
          </div>
        </div>

        <section className="profile-progress-card">
          <div className="profile-progress-heading">
            <div>
              <h3>Общий прогресс обучения</h3>
              <p>Твои результаты выполнения SQL-заданий</p>
            </div>

            <span>
              {progressLoading
                ? '...'
                : `${progress?.progress_percent ?? 0}%`}
            </span>
          </div>

          <div className="profile-progress-track">
            <div
              className="profile-progress-fill"
              style={{
                width: `${Math.min(
                  100,
                  Math.max(0, Number(progress?.progress_percent) || 0)
                )}%`
              }}
            />
          </div>

          <div className="profile-progress-footer">
            <span>
              Выполнено: {progress?.completed_exercises ?? 0}
            </span>
            <span>
              Всего заданий: {progress?.total_exercises ?? 0}
            </span>
          </div>
        </section>

        <section className="profile-stats-grid">

          <div className="profile-stat-card">
            <div className="profile-stat-icon">
              <BookOpen size={22} />
            </div>

            <h3>
              {progressLoading
                ? '...'
                : progress?.completed_lessons ?? 0}
            </h3>

            <p>Пройдено уроков</p>
          </div>

          <div className="profile-stat-card">
            <div className="profile-stat-icon">
              <Trophy size={22} />
            </div>

            <h3>
              {progressLoading
                ? '...'
                : progress?.completed_exercises ?? 0}
            </h3>

            <p>Выполнено заданий</p>
          </div>

          <div className="profile-stat-card">
            <div className="profile-stat-icon">
              <Clock size={22} />
            </div>

            <h3>
              {Math.floor(studySeconds / 3600)} ч.{' '}
              {Math.floor((studySeconds % 3600) / 60)} мин.
            </h3>

            <p>Время обучения</p>
          </div>

        </section>

        <section className="profile-bottom-card">
          <div>
            <h3>Продолжай обучение!</h3>
            <p>
              Изучай SQL, выполняй задания и развивай свои навыки.
            </p>
          </div>

          <Link to="/courses" className="primary-button">
            Начать обучение
          </Link>
        </section>

      </main>
    </div>
  )
}

export default Profile

