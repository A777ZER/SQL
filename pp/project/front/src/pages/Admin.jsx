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
  const [exercises, setExercises] = useState([])
  const [quizQuestions, setQuizQuestions] = useState([])
  const [quizForm, setQuizForm] = useState({
    lesson_id: '',
    question_text: '',
    question_type: 'single_choice',
    options: '[]',
    left_items: '[]',
    right_items: '[]',
    correct_answer: '""',
    explanation: '',
    order_index: 1,
    is_active: true,
  })
  const [editingQuizQuestion, setEditingQuizQuestion] = useState(null)
const emptyExercise = {
  lesson_id: '',
  slug: '',
  title: '',
  description: '',
  setup_sql: '',
  solution_sql: '',
  order_index: 1,
  is_active: true,
}

const [exerciseForm, setExerciseForm] = useState(emptyExercise)
const [editingExercise, setEditingExercise] = useState(null)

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
            if (tab === 'exercises') {
        const [courseData, lessonData, exerciseData] = await Promise.all([
          adminAPI.getCourses(),
          adminAPI.getLessons(),
          adminAPI.getExercises(),
        ])

        setCourses(Array.isArray(courseData) ? courseData : [])
        setLessons(Array.isArray(lessonData) ? lessonData : [])
        setExercises(Array.isArray(exerciseData) ? exerciseData : [])
      }
            if (tab === 'quiz') {
        const [lessonData, questionData] = await Promise.all([
          adminAPI.getLessons(),
          adminAPI.getQuizQuestions(),
        ])

        setLessons(Array.isArray(lessonData) ? lessonData : [])
        setQuizQuestions(Array.isArray(questionData) ? questionData : [])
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

    const saveExercise = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')
      setMessage('')

      const data = {
        ...exerciseForm,
        lesson_id: Number(exerciseForm.lesson_id),
        order_index: Number(exerciseForm.order_index),
      }

      if (editingExercise) {
        await adminAPI.updateExercise(editingExercise.id, data)
        setMessage('SQL-задание успешно обновлено')
      } else {
        await adminAPI.createExercise(data)
        setMessage('SQL-задание успешно создано')
      }

      setExerciseForm({
        ...emptyExercise,
        lesson_id: lessons[0]?.id || '',
      })
      setEditingExercise(null)

      await loadData()
    } catch (err) {
      setError(err.message || 'Не удалось сохранить SQL-задание')
    } finally {
      setSaving(false)
    }
  }

  const editExercise = (exercise) => {
    setEditingExercise(exercise)

    setExerciseForm({
      lesson_id: String(exercise.lesson_id),
      slug: exercise.slug,
      title: exercise.title,
      description: exercise.description,
      setup_sql: exercise.setup_sql || '',
      solution_sql: exercise.solution_sql || '',
      order_index: exercise.order_index,
      is_active: exercise.is_active,
    })

    setError('')
    setMessage('')
  }

  const toggleExercise = async (exercise) => {
    try {
      setError('')
      setMessage('')

      await adminAPI.updateExercise(exercise.id, {
        is_active: !exercise.is_active,
      })

      setMessage('Статус SQL-задания изменён')
      await loadData()
    } catch (err) {
      setError(err.message || 'Не удалось изменить статус задания')
    }
  }

  const cancelExerciseEdit = () => {
    setEditingExercise(null)
    setExerciseForm({
      ...emptyExercise,
      lesson_id: lessons[0]?.id || '',
    })
    setError('')
    setMessage('')
  }
  const saveQuizQuestion = async (event) => {
    event.preventDefault()

    try {
      setSaving(true)
      setError('')
      setMessage('')

      const data = {
        lesson_id: Number(quizForm.lesson_id),
        question_text: quizForm.question_text,
        question_type: quizForm.question_type,
        options: quizForm.question_type === 'matching'
          ? null
          : JSON.parse(quizForm.options || '[]'),
        left_items: quizForm.question_type === 'matching'
          ? JSON.parse(quizForm.left_items || '[]')
          : null,
        right_items: quizForm.question_type === 'matching'
          ? JSON.parse(quizForm.right_items || '[]')
          : null,
        correct_answer: JSON.parse(quizForm.correct_answer),
        explanation: quizForm.explanation,
        order_index: Number(quizForm.order_index),
      }

      if (editingQuizQuestion) {
        await adminAPI.updateQuizQuestion(editingQuizQuestion.id, data)
        setMessage('Вопрос успешно обновлён')
      } else {
        await adminAPI.createQuizQuestion(data)
        setMessage('Вопрос успешно создан')
      }

      setQuizForm({
        ...quizForm,
        lesson_id: String(lessons[0]?.id || ''),
        question_text: '',
        correct_answer: '""',
        explanation: '',
      })
      setEditingQuizQuestion(null)

      await loadData()
    } catch (err) {
      setError(err.message || 'Не удалось сохранить вопрос. Проверьте формат JSON.')
    } finally {
      setSaving(false)
    }
  }

  const editQuizQuestion = (question) => {
    setEditingQuizQuestion(question)

    setQuizForm({
      lesson_id: String(question.lesson_id),
      question_text: question.question_text || '',
      question_type: question.question_type,
      options: JSON.stringify(question.options || [], null, 2),
      left_items: JSON.stringify(question.left_items || [], null, 2),
      right_items: JSON.stringify(question.right_items || [], null, 2),
      correct_answer: JSON.stringify(question.correct_answer, null, 2),
      explanation: question.explanation || '',
      order_index: question.order_index || 1,
      is_active: question.is_active,
    })

    setError('')
    setMessage('')
  }

  const toggleQuizQuestion = async (question) => {
    try {
      setError('')
      setMessage('')

      await adminAPI.updateQuizQuestion(question.id, {
        is_active: !question.is_active,
      })

      setMessage('Статус вопроса изменён')
      await loadData()
    } catch (err) {
      setError(err.message || 'Не удалось изменить статус вопроса')
    }
  }

  const cancelQuizEdit = () => {
    setEditingQuizQuestion(null)
    setQuizForm({
      ...quizForm,
      lesson_id: String(lessons[0]?.id || ''),
      question_text: '',
      question_type: 'single_choice',
      options: '[]',
      left_items: '[]',
      right_items: '[]',
      correct_answer: '""',
      explanation: '',
      order_index: 1,
      is_active: true,
    })
    setError('')
    setMessage('')
  }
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

          {!loading && tab === 'exercises' && (
  <>
    <section className="admin-card">
      <h2>
        {editingExercise ? 'Редактирование SQL-задания' : 'Создание SQL-задания'}
      </h2>

      <form onSubmit={saveExercise}>
        <div className="admin-grid">
          <label className="admin-field">
            <span>Урок</span>
            <select
              value={exerciseForm.lesson_id}
              onChange={(e) =>
                setExerciseForm({ ...exerciseForm, lesson_id: e.target.value })
              }
              required
            >
              <option value="">Выберите урок</option>
              {lessons.map((lesson) => (
                <option key={lesson.id} value={lesson.id}>
                  {lesson.title}
                </option>
              ))}
            </select>
          </label>

          <label className="admin-field">
            <span>Название задания</span>
            <input
              value={exerciseForm.title}
              onChange={(e) =>
                setExerciseForm({ ...exerciseForm, title: e.target.value })
              }
              required
            />
          </label>

          <label className="admin-field">
            <span>Slug (уникальный идентификатор)</span>
            <input
              value={exerciseForm.slug}
              onChange={(e) =>
                setExerciseForm({ ...exerciseForm, slug: e.target.value })
              }
              required
            />
          </label>

          <label className="admin-field">
            <span>Порядок</span>
            <input
              type="number"
              value={exerciseForm.order_index}
              onChange={(e) =>
                setExerciseForm({ ...exerciseForm, order_index: e.target.value })
              }
            />
          </label>
        </div>

        <label className="admin-field">
          <span>Описание задания</span>
          <textarea
            value={exerciseForm.description}
            onChange={(e) =>
              setExerciseForm({ ...exerciseForm, description: e.target.value })
            }
            required
          />
        </label>

        <label className="admin-field">
          <span>SQL подготовки (setup.sql)</span>
          <textarea
            value={exerciseForm.setup_sql}
            onChange={(e) =>
              setExerciseForm({ ...exerciseForm, setup_sql: e.target.value })
            }
            rows={8}
          />
        </label>

        <label className="admin-field">
          <span>Правильное решение (solution.sql)</span>
          <textarea
            value={exerciseForm.solution_sql}
            onChange={(e) =>
              setExerciseForm({ ...exerciseForm, solution_sql: e.target.value })
            }
            rows={8}
          />
        </label>

        <label className="admin-field">
          <input
            type="checkbox"
            checked={exerciseForm.is_active}
            onChange={(e) =>
              setExerciseForm({ ...exerciseForm, is_active: e.target.checked })
            }
          />
          Активное задание
        </label>

        <div className="admin-actions">
          <button className="admin-button" type="submit" disabled={saving}>
            {saving ? 'Сохранение...' : editingExercise ? 'Сохранить изменения' : 'Создать задание'}
          </button>

          {editingExercise && (
            <button className="admin-button" type="button" onClick={cancelExerciseEdit}>
              Отмена
            </button>
          )}
        </div>
      </form>
    </section>

    <section className="admin-card">
      <h2>Список SQL-заданий</h2>

      {exercises.length === 0 ? (
        <p>SQL-заданий пока нет.</p>
      ) : (
        <div className="admin-list">
          {exercises.map((exercise) => (
            <div className="admin-list-item" key={exercise.id}>
              <div>
                <strong>{exercise.title}</strong>
                <p>{exercise.slug}</p>
                <p>
                  {lessons.find((lesson) => lesson.id === exercise.lesson_id)?.title
                    || `Урок №${exercise.lesson_id}`}
                </p>
                <span>
                  {exercise.is_active ? 'Активно' : 'Отключено'}
                </span>
              </div>

              <div className="admin-actions">
                <button className="admin-button" type="button" onClick={() => editExercise(exercise)}>
                  <Pencil size={16} />
                  Изменить
                </button>

                <button className="admin-button" type="button" onClick={() => toggleExercise(exercise)}>
                  <Power size={16} />
                  {exercise.is_active ? 'Отключить' : 'Включить'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  </>
)}

{!loading && tab === 'quiz' && (
  <section className="admin-card">
    <h2>Управление тестами</h2>

    <form onSubmit={saveQuizQuestion}>
      <div className="admin-grid">
        <label className="admin-field">
          Урок
          <select
            value={quizForm.lesson_id}
            onChange={(e) =>
              setQuizForm({ ...quizForm, lesson_id: e.target.value })
            }
            required
          >
            <option value="">Выберите урок</option>
            {lessons.map((lesson) => (
              <option key={lesson.id} value={lesson.id}>
                {lesson.title}
              </option>
            ))}
          </select>
        </label>

        <label className="admin-field">
          Тип вопроса
          <select
            value={quizForm.question_type}
            onChange={(e) =>
              setQuizForm({ ...quizForm, question_type: e.target.value })
            }
          >
            <option value="single_choice">Один правильный ответ</option>
            <option value="multiple_choice">Несколько правильных ответов</option>
            <option value="matching">Сопоставление</option>
          </select>
        </label>

        <label className="admin-field">
          Текст вопроса
          <textarea
            value={quizForm.question_text}
            onChange={(e) =>
              setQuizForm({ ...quizForm, question_text: e.target.value })
            }
            required
          />
        </label>

        {quizForm.question_type !== 'matching' ? (
          <label className="admin-field">
            Варианты ответов (JSON)
            <textarea
              value={quizForm.options}
              onChange={(e) =>
                setQuizForm({ ...quizForm, options: e.target.value })
              }
              placeholder='[{"id":"a","text":"Ответ A"},{"id":"b","text":"Ответ B"}]'
            />
          </label>
        ) : (
          <>
            <label className="admin-field">
              Левая сторона (JSON)
              <textarea
                value={quizForm.left_items}
                onChange={(e) =>
                  setQuizForm({ ...quizForm, left_items: e.target.value })
                }
                placeholder='[{"id":"a","text":"SELECT"}]'
              />
            </label>

            <label className="admin-field">
              Правая сторона (JSON)
              <textarea
                value={quizForm.right_items}
                onChange={(e) =>
                  setQuizForm({ ...quizForm, right_items: e.target.value })
                }
                placeholder='[{"id":"b","text":"Выборка данных"}]'
              />
            </label>
          </>
        )}

        <label className="admin-field">
          Правильный ответ (JSON)
          <textarea
            value={quizForm.correct_answer}
            onChange={(e) =>
              setQuizForm({ ...quizForm, correct_answer: e.target.value })
            }
            required
          />
        </label>

        <label className="admin-field">
          Пояснение к ответу
          <textarea
            value={quizForm.explanation}
            onChange={(e) =>
              setQuizForm({ ...quizForm, explanation: e.target.value })
            }
          />
        </label>

        <label className="admin-field">
          Порядок вопроса
          <input
            type="number"
            min="1"
            value={quizForm.order_index}
            onChange={(e) =>
              setQuizForm({ ...quizForm, order_index: e.target.value })
            }
          />
        </label>
      </div>

      <div className="admin-actions">
        <button className="admin-button" type="submit" disabled={saving}>
          {saving ? 'Сохранение...' : editingQuizQuestion ? 'Сохранить изменения' : 'Создать вопрос'}
        </button>

        {editingQuizQuestion && (
          <button
            className="admin-button"
            type="button"
            onClick={cancelQuizEdit}
          >
            Отмена
          </button>
        )}
      </div>
    </form>

    <h3>Список вопросов</h3>

    <div className="admin-list">
      {quizQuestions.map((question) => (
        <div className="admin-list-item" key={question.id}>
          <div>
            <strong>{question.question_text}</strong>
            <p className="admin-muted">
              {question.question_type} · Урок ID: {question.lesson_id}
            </p>
            <span className="admin-status">
              {question.is_active ? 'Активен' : 'Отключён'}
            </span>
          </div>

          <div className="admin-actions">
            <button
              className="admin-button"
              type="button"
              onClick={() => editQuizQuestion(question)}
            >
              Изменить
            </button>

            <button
              className="admin-button"
              type="button"
              onClick={() => toggleQuizQuestion(question)}
            >
              {question.is_active ? 'Отключить' : 'Включить'}
            </button>
          </div>
        </div>
      ))}

      {quizQuestions.length === 0 && (
        <p className="admin-muted">Пока вопросов нет.</p>
      )}
    </div>
  </section>
)}
        </div>
      </main>
    </div>
  )
  
}
export default Admin
