import Sidebar from '../components/Sidebar'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  GraduationCap,
  Code2,
  Trophy,
  ArrowRight,
  BookMarked,
  Clock,
  AlertCircle,
  Loader
} from 'lucide-react'
import { coursesAPI } from '../services/api'

function Courses() {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadCourses() {
      try {
        const data = await coursesAPI.getAll()
        setCourses(Array.isArray(data) ? data : [])
      } catch (err) {
        setError(err.message || 'Не удалось загрузить курсы')
      } finally {
        setLoading(false)
      }
    }

    loadCourses()
  }, [])

  return (
    <div className="app-layout courses-layout">
      <Sidebar />

      <main className="main-content courses-content">
        <div className="breadcrumb">
          SQL Trainer / Курсы
        </div>

        <section className="welcome-section courses-welcome">
          <div className="welcome-text">
            <div className="eyebrow">SQL TRAINER</div>
            <h1>📚 Обучающие курсы</h1>
            <p>
              Изучай SQL с нуля, проходи уроки и закрепляй знания
              на практических заданиях.
            </p>
          </div>

          <div className="courses-welcome-icon">
            <GraduationCap size={76} />
          </div>
        </section>

        <div className="courses-heading">
          <div>
            <h2>Доступные курсы</h2>
            <p>Выбери направление обучения и начни заниматься</p>
          </div>

          <span className="courses-count">
            {courses.length} курсов
          </span>
        </div>

        {loading ? (
          <div className="courses-state">
            <Loader size={25} className="courses-loader" />
            <p>Загружаем курсы...</p>
          </div>
        ) : error ? (
          <div className="courses-state courses-error">
            <AlertCircle size={28} />
            <h3>Не удалось загрузить курсы</h3>
            <p>{error}</p>
          </div>
        ) : courses.length === 0 ? (
          <div className="courses-state">
            <BookMarked size={42} />
            <h3>Пока нет доступных курсов</h3>
            <p>Новые курсы появятся здесь после добавления.</p>
          </div>
        ) : (
          <div className="courses-cards-grid">
            {courses.map((course, index) => (
              <article className="courses-card" key={course.id}>
                <div className="courses-card-top">
                  <div className="courses-card-icon">
                    <GraduationCap size={28} />
                  </div>

                  <span className="courses-card-number">
                    КУРС {String(index + 1).padStart(2, '0')}
                  </span>
                </div>

                <div className="courses-card-body">
                  <h3>{course.title}</h3>

                  <p>
                    {course.description ||
                      'Изучай новые темы SQL и закрепляй полученные знания на практике.'}
                  </p>
                </div>

                <div className="courses-card-info">
                  <span>
                    <BookOpen size={15} />
                    Обучение SQL
                  </span>

                  <span>
                    <Clock size={15} />
                    В своём темпе
                  </span>
                </div>

                <div className="courses-card-footer">
                  <Link
                    to={`/lessons?course_id=${course.id}`}
                    className="courses-open-button"
                  >
                    Перейти к урокам
                    <ArrowRight size={17} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default Courses
