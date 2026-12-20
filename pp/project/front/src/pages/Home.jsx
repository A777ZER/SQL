import Sidebar from '../components/Sidebar'
import {
  BookOpen,
  Code2,
  Trophy,
  Play,
  Database,
  GraduationCap,
  Target,
  Clock
} from 'lucide-react'

import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'

const courses = [
  {
    icon: <Database size={22} />,
    title: 'Основы SQL',
    description: 'Познакомься с базами данных и изучи основные SQL-команды.',
    lessons: 'Основной курс',
    level: 'Начальный уровень',
    path: '/courses'
  },
  {
    icon: <Code2 size={22} />,
    title: 'SQL-практика',
    description: 'Закрепи знания на практических заданиях и научись писать запросы.',
    lessons: 'Практические задания',
    level: 'Для начинающих',
    path: '/trainer'
  },
  {
    icon: <BookOpen size={22} />,
    title: 'Работа с таблицами',
    description: 'Научись создавать таблицы, добавлять и изменять данные.',
    lessons: 'Изучение команд',
    level: 'Средний уровень',
    path: '/courses'
  },
  {
    icon: <Target size={22} />,
    title: 'Продвинутый SQL',
    description: 'Изучи объединения таблиц, подзапросы и сложные запросы.',
    lessons: 'Углублённое обучение',
    level: 'Продвинутый уровень',
    path: '/courses'
  }
]

function Home() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    try {
      await logout()
      navigate('/login')
    } catch (error) {
      console.error('Ошибка выхода:', error)
    }
  }

  return (
    <div className="app-layout">

      <Sidebar />

      <main className="main-content">

        <header className="topbar">
          <div className="breadcrumb">
            SQL Trainer / Главная
          </div>

          <div className="user-profile">
            <div className="avatar">
              {user?.email ? user.email[0].toUpperCase() : 'U'}
            </div>

            <div>
              <div className="user-name">
                {loading ? 'Загрузка...' : user?.email || 'Гость'}
              </div>

              <div className="user-role">
                {user?.role === 'admin' ? 'Администратор' : 'Студент'}
              </div>
            </div>

            {user && (
              <button
                className="logout-button"
                onClick={handleLogout}
              >
                Выйти
              </button>
            )}
          </div>
        </header>

        <section className="welcome-section">
          <div className="welcome-text">
            <div className="eyebrow">
              ПЛАТФОРМА ДЛЯ ИЗУЧЕНИЯ SQL
            </div>

            <h1>
              Изучай SQL.
              <br />
              Практикуйся. <span>Развивайся.</span>
            </h1>

            <p>
              Освой язык SQL с нуля, изучай теорию,
              выполняй практические задания и проверяй
              свои знания в интерактивном тренажёре.
            </p>

            <Link to="/courses" className="primary-button">
              <Play size={16} />
              Начать обучение
            </Link>
          </div>

          <div className="welcome-art">
            <Database size={110} strokeWidth={1.2} />
          </div>
        </section>

        <div className="section-heading">
          <h2>Моя статистика</h2>
          <span>Общий обзор</span>
        </div>

        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-icon">
                <BookOpen size={20} />
              </div>
            </div>
            <h3>0</h3>
            <p>Пройдено уроков</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-icon">
                <Trophy size={20} />
              </div>
            </div>
            <h3>0</h3>
            <p>Выполнено заданий</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-icon">
                <Clock size={20} />
              </div>
            </div>
            <h3>0 ч</h3>
            <p>Время обучения</p>
          </div>
        </section>

        <div className="section-heading">
          <h2>Направления обучения</h2>
          <span>Выбери свой курс</span>
        </div>

        <section className="courses-grid">
          {courses.map((course, index) => (
            <div className="course-card" key={index}>
              <div className="course-icon">
                {course.icon}
              </div>

              <h3>{course.title}</h3>
              <p>{course.description}</p>

              <div className="course-footer">
                <span>{course.level}</span>

                <Link
                  to={course.path}
                  className="course-link"
                  aria-label={`Изучить: ${course.title}`}
                >
                  Изучить →
                </Link>
              </div>
            </div>
          ))}
        </section>

      </main>
    </div>
  )
}

export default Home
