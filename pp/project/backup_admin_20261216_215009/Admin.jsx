import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Users, BookOpen, GraduationCap, RefreshCw, Home } from 'lucide-react'
import { adminAPI } from '../services/api'

function Admin() {
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadStudents = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await adminAPI.getStudents()
      setStudents(Array.isArray(data) ? data : data?.students || [])
    } catch (err) {
      setError(err.message || 'Не удалось загрузить список учеников')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStudents()
  }, [])

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="logo">
          <div className="logo-icon">S</div>
          <div className="logo-name">SQL <span>TRAINER</span></div>
        </div>

        <div className="menu-label">УПРАВЛЕНИЕ</div>

        <nav className="nav-menu">
          <Link to="/" className="nav-item">
            <Home size={18} /> Главная
          </Link>
          <Link to="/courses" className="nav-item">
            <BookOpen size={18} /> Курсы
          </Link>
          <Link to="/trainer" className="nav-item">
            <GraduationCap size={18} /> Практика SQL
          </Link>
          <Link to="/profile" className="nav-item">
            <Users size={18} /> Мой прогресс
          </Link>
          <Link to="/admin" className="nav-item active">
            Панель администратора
          </Link>
        </nav>
      </aside>

      <main className="main-content">
        <div className="breadcrumb">SQL Trainer / Администрирование</div>

        <section className="welcome-section" style={{ marginTop: 35 }}>
          <div className="welcome-text">
            <div className="eyebrow">УПРАВЛЕНИЕ ПЛАТФОРМОЙ</div>
            <h1>Панель администратора</h1>
            <p>Управление пользователями и контроль учебного процесса.</p>
          </div>
        </section>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <span>Всего учеников</span>
              <Users size={22} />
            </div>
            <h2>{students.length}</h2>
            <p>Зарегистрированные пользователи</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Раздел платформы</span>
              <BookOpen size={22} />
            </div>
            <h2>SQL</h2>
            <p>Интерактивное обучение</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Формат обучения</span>
              <GraduationCap size={22} />
            </div>
            <h2>Практика</h2>
            <p>Теория и выполнение запросов</p>
          </div>
        </div>

        <section className="course-card" style={{ marginTop: 25 }}>
          <div className="section-heading">
            <div>
              <h2>Список учеников</h2>
              <p>Пользователи, зарегистрированные на платформе</p>
            </div>
            <button className="primary-button" onClick={loadStudents}>
              <RefreshCw size={16} /> Обновить
            </button>
          </div>

          {loading && <p>Загрузка списка учеников...</p>}

          {error && (
            <p style={{ color: '#ef7777', marginTop: 20 }}>
              {error}
            </p>
          )}

          {!loading && !error && students.length === 0 && (
            <p style={{ marginTop: 20 }}>
              Пока нет зарегистрированных учеников.
            </p>
          )}

          {!loading && !error && students.length > 0 && (
            <div style={{ overflowX: 'auto', marginTop: 20 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', padding: 12 }}>ID</th>
                    <th style={{ textAlign: 'left', padding: 12 }}>Имя</th>
                    <th style={{ textAlign: 'left', padding: 12 }}>Email</th>
                    <th style={{ textAlign: 'left', padding: 12 }}>Роль</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td style={{ padding: 12 }}>{student.id}</td>
                      <td style={{ padding: 12 }}>
                        {student.full_name || student.name || '—'}
                      </td>
                      <td style={{ padding: 12 }}>{student.email || '—'}</td>
                      <td style={{ padding: 12 }}>{student.role || 'student'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default Admin