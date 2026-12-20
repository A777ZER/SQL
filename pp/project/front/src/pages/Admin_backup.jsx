import Sidebar from '../components/Sidebar'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Users,
  BookOpen,
  GraduationCap,
  RefreshCw,
  Home,
  Plus,
  Pencil,
  Power,
} from 'lucide-react'
import { adminAPI } from '../services/api'

const emptyCourse = {
  slug: '',
  title: '',
  description: '',
}

const emptyLesson = {
  course_id: '',
  slug: '',
  title: '',
  description: '',
  content: '',
  level: 'beginner',
  order_index: 1,
}

function Admin() {
  const [tab, setTab] = useState('students')

  const [students, setStudents] = useState([])
  const [courses, setCourses] = useState([])
  const [lessons, setLessons] = useState([])

  const [courseForm, setCourseForm] = useState(emptyCourse)
  const [lessonForm, setLessonForm] = useState(emptyLesson)

  const [editingCourse, setEditingCourse] = useState(null)
  const [editingLesson, setEditingLesson] = useState(null)

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadData = async () => {
    try {
      setLoading(true)
      setError('')
      setMessage('')

      if (tab === 'students') {
        const data = await adminAPI.getStudents()
        setStudents(Array.isArray(data) ? data : data?.students || [])
      }

      if (tab === 'courses') {
        const data = await adminAPI.getCourses()
        setCourses(Array.isArray(data) ? data : [])
      }

      if (tab === 'lessons') {
        const [courseData, lessonData] = await Promise.all([
          adminAPI.getCourses(),
          adminAPI.getLessons(),
        ])

        setCourses(Array.isArray(courseData) ? courseData : [])
        setLessons(Array.isArray(lessonData) ? lessonData : [])
      }
    } catch (err) {
      setError(err.message || 'Не удалось загрузить данные')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [tab])

  const saveCourse = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')
      setMessage('')

      if (editingCourse) {
        await adminAPI.updateCourse(editingCourse.id, courseForm)
        setMessage('Курс успешно обновлён')
      } else {
        await adminAPI.createCourse(courseForm)
        setMessage('Курс успешно создан')
      }

      setCourseForm(emptyCourse)
      setEditingCourse(null)
      const data = await adminAPI.getCourses()
      setCourses(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Не удалось сохранить курс')
    } finally {
      setSaving(false)
    }
  }

  const editCourse = (course) => {
    setEditingCourse(course)
    setCourseForm({
      slug: course.slug || '',
      title: course.title || '',
      description: course.description || '',
    })
    setMessage('')
    setError('')
  }

  const toggleCourse = async (course) => {
    try {
      setError('')
      await adminAPI.updateCourse(course.id, {
        is_active: !course.is_active,
      })
      setMessage(
        course.is_active
          ? 'Курс отключён'
          : 'Курс включён',
      )
      const data = await adminAPI.getCourses()
      setCourses(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Не удалось изменить статус курса')
    }
  }

  const saveLesson = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')
      setMessage('')

      const data = {
        ...lessonForm,
        course_id: Number(lessonForm.course_id),
        order_index: Number(lessonForm.order_index),
      }

      if (editingLesson) {
        await adminAPI.updateLesson(editingLesson.id, data)
        setMessage('Урок успешно обновлён')
      } else {
        await adminAPI.createLesson(data)
        setMessage('Урок успешно создан')
      }

      setLessonForm({
        ...emptyLesson,
        course_id: courses[0]?.id || '',
      })
      setEditingLesson(null)

      const result = await adminAPI.getLessons()
      setLessons(Array.isArray(result) ? result : [])
    } catch (err) {
      setError(err.message || 'Не удалось сохранить урок')
    } finally {
      setSaving(false)
    }
  }

  const editLesson = (lesson) => {
    setEditingLesson(lesson)
    setLessonForm({
      course_id: lesson.course_id || '',
      slug: lesson.slug || '',
      title: lesson.title || '',
      description: lesson.description || '',
      content: lesson.content || '',
      level: lesson.level || 'beginner',
      order_index: lesson.order_index || 1,
    })
    setMessage('')
    setError('')
  }

  const toggleLesson = async (lesson) => {
    try {
      setError('')
      await adminAPI.updateLesson(lesson.id, {
        is_active: !lesson.is_active,
      })
      setMessage(
        lesson.is_active
          ? 'Урок отключён'
          : 'Урок включён',
      )

      const data = await adminAPI.getLessons()
      setLessons(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Не удалось изменить статус урока')
    }
  }

  const cancelCourseEdit = () => {
    setEditingCourse(null)
    setCourseForm(emptyCourse)
    setError('')
    setMessage('')
  }

  const cancelLessonEdit = () => {
    setEditingLesson(null)
    setLessonForm({
      ...emptyLesson,
      course_id: courses[0]?.id || '',
    })
    setError('')
    setMessage('')
  }

  const tabs = [
    { id: 'students', label: 'Ученики' },
    { id: 'courses', label: 'Курсы' },
    { id: 'lessons', label: 'Уроки' },
    { id: 'exercises', label: 'SQL-задания' },
    { id: 'quiz', label: 'Тесты' },
  ]

  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-content">
        <div className="admin-panel">
          <div className="breadcrumb">
            SQL Trainer / Администрирование
          </div>

          <section className="welcome-section" style={{ marginTop: 35 }}>
            <div className="welcome-text">
              <div className="eyebrow">УПРАВЛЕНИЕ ПЛАТФОРМОЙ</div>
              <h1>Панель администратора</h1>
              <p>Управление пользователями и учебным контентом.</p>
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
                <span>Курсы</span>
                <BookOpen size={22} />
              </div>
              <h2>{courses.length}</h2>
              <p>Учебные программы</p>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Уроки</span>
                <GraduationCap size={22} />
              </div>
              <h2>{lessons.length}</h2>
              <p>Теоретические материалы</p>
            </div>
          </div>

          <div className="admin-tabs">
            {tabs.map((item) => (
              <button
                key={item.id}
                className={`admin-tab ${tab === item.id ? 'active' : ''}`}
                onClick={() => {
                  setTab(item.id)
                  setError('')
                  setMessage('')
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="admin-card" style={{ color: '#ef7777' }}>
              {error}
            </div>
          )}

          {message && (
            <div className="admin-card">
              {message}
            </div>
          )}

          {loading && (
            <div className="admin-card">
              Загрузка данных...
            </div>
          )}

          {!loading && tab === 'students' && (
            <section className="admin-card">
              <div className="section-heading">
                <div>
                  <h2>Список учеников</h2>
                  <p>Зарегистрированные пользователи платформы</p>
                </div>
                <button className="admin-button" onClick={loadData}>
                  <RefreshCw size={16} /> Обновить
                </button>
              </div>

              {students.length === 0 ? (
                <p>Пока нет зарегистрированных учеников.</p>
              ) : (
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
                          <td style={{ padding: 12 }}>
                            {student.role || 'student'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {!loading && tab === 'courses' && (
            <>
              <section className="admin-card">
                <h2>
                  {editingCourse ? 'Редактирование курса' : 'Создание курса'}
                </h2>

                <form onSubmit={saveCourse}>
                  <div className="admin-grid">
                    <label className="admin-field">
                      Название курса
                      <input
                        required
                        value={courseForm.title}
                        onChange={(e) =>
                          setCourseForm({ ...courseForm, title: e.target.value })
                        }
                        placeholder="Например, SQL с нуля"
                      />
                    </label>

                    <label className="admin-field">
                      URL-идентификатор (slug)
                      <input
                        required
                        value={courseForm.slug}
                        onChange={(e) =>
                          setCourseForm({ ...courseForm, slug: e.target.value })
                        }
                        placeholder="sql-basics"
                      />
                    </label>
                  </div>

                  <label className="admin-field">
                    Описание курса
                    <textarea
                      value={courseForm.description}
                      onChange={(e) =>
                        setCourseForm({
                          ...courseForm,
                          description: e.target.value,
                        })
                      }
                      placeholder="Краткое описание курса"
                    />
                  </label>

                  <div className="admin-actions">
                    <button className="admin-button" type="submit" disabled={saving}>
                      <Plus size={16} />
                      {saving
                        ? 'Сохранение...'
                        : editingCourse
                          ? 'Сохранить изменения'
                          : 'Создать курс'}
                    </button>

                    {editingCourse && (
                      <button
                        className="admin-button"
                        type="button"
                        onClick={cancelCourseEdit}
                      >
                        Отмена
                      </button>
                    )}
                  </div>
                </form>
              </section>

              <section className="admin-card">
                <div className="section-heading">
                  <div>
                    <h2>Все курсы</h2>
                    <p>Включая отключённые курсы</p>
                  </div>
                  <button className="admin-button" onClick={loadData}>
                    <RefreshCw size={16} /> Обновить
                  </button>
                </div>

                <div className="admin-list">
                  {courses.map((course) => (
                    <div className="admin-list-item" key={course.id}>
                      <div>
                        <strong>{course.title}</strong>
                        <div className="admin-muted">
                          ID: {course.id} · {course.slug}
                        </div>
                        <div className="admin-muted">
                          {course.description}
                        </div>
                        <span className="admin-status">
                          {course.is_active ? 'Активен' : 'Отключён'}
                        </span>
                      </div>

                      <div className="admin-actions">
                        <button
                          className="admin-button"
                          onClick={() => editCourse(course)}
                        >
                          <Pencil size={15} /> Изменить
                        </button>
                        <button
                          className="admin-button"
                          onClick={() => toggleCourse(course)}
                        >
                          <Power size={15} />
                          {course.is_active ? 'Отключить' : 'Включить'}
                        </button>
                      </div>
                    </div>
                  ))}

                  {courses.length === 0 && <p>Курсов пока нет.</p>}
                </div>
              </section>
            </>
          )}

          {!loading && tab === 'lessons' && (
            <>
              <section className="admin-card">
                <h2>
                  {editingLesson ? 'Редактирование урока' : 'Создание урока'}
                </h2>

                <form onSubmit={saveLesson}>
                  <label className="admin-field">
                    Курс
                    <select
                      required
                      value={lessonForm.course_id}
                      onChange={(e) =>
                        setLessonForm({
                          ...lessonForm,
                          course_id: e.target.value,
                        })
                      }
                    >
                      <option value="">Выбери курс</option>
                      {courses.map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.title}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="admin-grid">
                    <label className="admin-field">
                      Название урока
                      <input
                        required
                        value={lessonForm.title}
                        onChange={(e) =>
                          setLessonForm({ ...lessonForm, title: e.target.value })
                        }
                        placeholder="Например, Команда SELECT"
                      />
                    </label>

                    <label className="admin-field">
                      URL-идентификатор (slug)
                      <input
                        required
                        value={lessonForm.slug}
                        onChange={(e) =>
                          setLessonForm({ ...lessonForm, slug: e.target.value })
                        }
                        placeholder="select-basics"
                      />
                    </label>

                    <label className="admin-field">
                      Уровень сложности
                      <select
                        value={lessonForm.level}
                        onChange={(e) =>
                          setLessonForm({ ...lessonForm, level: e.target.value })
                        }
                      >
                        <option value="beginner">Начальный</option>
                        <option value="intermediate">Средний</option>
                        <option value="advanced">Продвинутый</option>
                      </select>
                    </label>

                    <label className="admin-field">
                      Порядок урока
                      <input
                        type="number"
                        min="1"
                        required
                        value={lessonForm.order_index}
                        onChange={(e) =>
                          setLessonForm({
                            ...lessonForm,
                            order_index: e.target.value,
                          })
                        }
                      />
                    </label>
                  </div>

                  <label className="admin-field">
                    Краткое описание
                    <textarea
                      value={lessonForm.description}
                      onChange={(e) =>
                        setLessonForm({
                          ...lessonForm,
                          description: e.target.value,
                        })
                      }
                      placeholder="Описание урока"
                    />
                  </label>

                  <label className="admin-field">
                    Теоретический материал
                    <textarea
                      className="admin-content"
                      value={lessonForm.content}
                      onChange={(e) =>
                        setLessonForm({
                          ...lessonForm,
                          content: e.target.value,
                        })
                      }
                      placeholder="Текст урока в формате Markdown..."
                    />
                  </label>

                  <div className="admin-actions">
                    <button
                      className="admin-button"
                      type="submit"
                      disabled={saving || courses.length === 0}
                    >
                      <Plus size={16} />
                      {saving
                        ? 'Сохранение...'
                        : editingLesson
                          ? 'Сохранить изменения'
                          : 'Создать урок'}
                    </button>

                    {editingLesson && (
                      <button
                        className="admin-button"
                        type="button"
                        onClick={cancelLessonEdit}
                      >
                        Отмена
                      </button>
                    )}
                  </div>

                  {courses.length === 0 && (
                    <p>Сначала создай хотя бы один курс.</p>
                  )}
                </form>
              </section>

              <section className="admin-card">
                <div className="section-heading">
                  <div>
                    <h2>Все уроки</h2>
                    <p>Включая отключённые уроки</p>
                  </div>
                  <button className="admin-button" onClick={loadData}>
                    <RefreshCw size={16} /> Обновить
                  </button>
                </div>

                <div className="admin-list">
                  {lessons.map((lesson) => {
                    const course = courses.find(
                      (item) => item.id === lesson.course_id,
                    )

                    return (
                      <div className="admin-list-item" key={lesson.id}>
                        <div>
                          <strong>{lesson.title}</strong>
                          <div className="admin-muted">
                            ID: {lesson.id} · {lesson.slug}
                          </div>
                          <div className="admin-muted">
                            Курс: {course?.title || `ID ${lesson.course_id}`}
                            {' · '}
                            Уровень: {lesson.level}
                            {' · '}
                            Порядок: {lesson.order_index}
                          </div>
                          <span className="admin-status">
                            {lesson.is_active ? 'Активен' : 'Отключён'}
                          </span>
                        </div>

                        <div className="admin-actions">
                          <button
                            className="admin-button"
                            onClick={() => editLesson(lesson)}
                          >
                            <Pencil size={15} /> Изменить
                          </button>
                          <button
                            className="admin-button"
                            onClick={() => toggleLesson(lesson)}
                          >
                            <Power size={15} />
                            {lesson.is_active ? 'Отключить' : 'Включить'}
                          </button>
                        </div>
                      </div>
                    )
                  })}

                  {lessons.length === 0 && <p>Уроков пока нет.</p>}
                </div>
              </section>
            </>
          )}

          {!loading && (tab === 'exercises' || tab === 'quiz') && (
            <section className="admin-card">
              <h2>
                {tab === 'exercises' ? 'Управление SQL-заданиями' : 'Управление тестами'}
              </h2>
              <p>
                Этот раздел подключим следующим этапом.
              </p>
            </section>
          )}
        </div>
      </main>
    </div>
  )
}

export default Admin
