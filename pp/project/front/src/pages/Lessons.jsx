import Sidebar from '../components/Sidebar'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  BookOpen,
  GraduationCap,
  Code2,
  Trophy,
  ArrowLeft,
  Clock,
  BookMarked,
  AlertCircle,
  Loader,
  Play,
  ChevronRight
} from 'lucide-react'
import { lessonsAPI } from '../services/api'
import QuizSection from './QuizSection'

// Преобразование Markdown в читаемые элементы
function renderInline(text) {
  const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g)

  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>
    }

    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={index}
          style={{
            background: '#252d43',
            color: '#b8a5ff',
            padding: '2px 6px',
            borderRadius: 5,
            fontSize: '0.9em'
          }}
        >
          {part.slice(1, -1)}
        </code>
      )
    }

    return part
  })
}

function MarkdownContent({ content }) {
  const lines = String(content || '').split('\n')
  const blocks = []

  let paragraph = []
  let list = []
  let listType = ''
  let code = null

  function flushParagraph() {
    if (paragraph.length) {
      blocks.push({
        type: 'paragraph',
        text: paragraph.join(' ')
      })
      paragraph = []
    }
  }

  function flushList() {
    if (list.length) {
      blocks.push({
        type: listType,
        items: [...list]
      })
      list = []
      listType = ''
    }
  }

  lines.forEach((line) => {
    const trimmed = line.trim()

    if (trimmed.startsWith('```')) {
      flushParagraph()
      flushList()

      if (code !== null) {
        blocks.push({ type: 'code', text: code.join('\n') })
        code = null
      } else {
        code = []
      }

      return
    }

    if (code !== null) {
      code.push(line)
      return
    }

    if (!trimmed) {
      flushParagraph()
      flushList()
      return
    }

    const heading = trimmed.match(/^(#{1,3})\s+(.+)$/)

    if (heading) {
      flushParagraph()
      flushList()
      blocks.push({
        type: 'heading',
        level: heading[1].length,
        text: heading[2]
      })
      return
    }

    const unordered = trimmed.match(/^[-*]\s+(.+)$/)
    const ordered = trimmed.match(/^\d+[.)]\s+(.+)$/)

    if (unordered || ordered) {
      flushParagraph()

      const type = unordered ? 'unordered' : 'ordered'

      if (listType && listType !== type) {
        flushList()
      }

      listType = type
      list.push(unordered ? unordered[1] : ordered[1])
      return
    }

    flushList()
    paragraph.push(trimmed)
  })

  flushParagraph()
  flushList()

  if (code !== null) {
    blocks.push({ type: 'code', text: code.join('\n') })
  }

  return (
    <div className="lesson-theory-content">
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          const Tag = `h${block.level + 1}`

          return (
            <Tag
              key={index}
              style={{
                color: '#ffffff',
                marginTop: 28,
                marginBottom: 13,
                fontSize: block.level === 1 ? 25 : block.level === 2 ? 21 : 18
              }}
            >
              {renderInline(block.text)}
            </Tag>
          )
        }

        if (block.type === 'paragraph') {
          return (
            <p
              key={index}
              style={{
                color: '#c4cbe0',
                lineHeight: 1.8,
                fontSize: 16,
                marginBottom: 16
              }}
            >
              {renderInline(block.text)}
            </p>
          )
        }

        if (block.type === 'code') {
          return (
            <pre
              key={index}
              style={{
                background: '#0b1020',
                border: '1px solid #303957',
                borderRadius: 12,
                padding: 20,
                overflowX: 'auto',
                margin: '18px 0 24px',
                color: '#b9c9ff',
                fontSize: 14,
                lineHeight: 1.7
              }}
            >
              <code>{block.text}</code>
            </pre>
          )
        }

        if (block.type === 'unordered' || block.type === 'ordered') {
          const Tag = block.type === 'unordered' ? 'ul' : 'ol'

          return (
            <Tag
              key={index}
              style={{
                color: '#c4cbe0',
                lineHeight: 1.9,
                paddingLeft: 26,
                marginBottom: 20
              }}
            >
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInline(item)}</li>
              ))}
            </Tag>
          )
        }

        return null
      })}
    </div>
  )
}

function Lessons() {
  const [searchParams] = useSearchParams()
  const courseId = searchParams.get('course_id')
  const lessonId = searchParams.get('lesson_id')

  const [lessons, setLessons] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadLessons() {
      try {
        setLoading(true)
        setError('')

        const data = await lessonsAPI.getAll(courseId)
        setLessons(Array.isArray(data) ? data : [])
      } catch (err) {
        setError(err.message || 'Не удалось загрузить уроки')
      } finally {
        setLoading(false)
      }
    }

    loadLessons()
  }, [courseId])

  const selectedLesson = lessons.find(
    lesson => String(lesson.id) === String(lessonId)
  )

  const lessonsUrl = courseId
  ? `/lessons?course_id=${encodeURIComponent(courseId)}`
  : '/lessons'
  
  const trainerUrl = selectedLesson
    ? `/trainer?lesson_id=${selectedLesson.id}`
    : '/trainer'

  function getLevel(level) {
    if (level === 'beginner') return 'Начальный уровень'
    if (level === 'intermediate') return 'Средний уровень'
    if (level === 'advanced') return 'Продвинутый уровень'
    return 'Обучение SQL'
  }

  return (
    <div className="app-layout courses-layout">
      <Sidebar />

      <main className="main-content courses-content">
        <div className="breadcrumb">
          SQL Trainer / Курсы / Уроки
          {selectedLesson && ` / ${selectedLesson.title}`}
        </div>

        {loading ? (
          <div className="courses-state">
            <Loader size={25} className="courses-loader" />
            <p>Загружаем уроки...</p>
          </div>
        ) : error ? (
          <div className="courses-state courses-error">
            <AlertCircle size={28} />
            <h3>Не удалось загрузить уроки</h3>
            <p>{error}</p>
          </div>
        ) : selectedLesson ? (
          <>
            <Link
              to={lessonsUrl}
              className="courses-open-button"
              style={{ marginBottom: 25 }}
            >
              <ArrowLeft size={17} />
              Вернуться к урокам
            </Link>

            <section className="welcome-section courses-welcome">
              <div className="welcome-text">
                <div className="eyebrow">
                  УРОК {String(lessons.indexOf(selectedLesson) + 1).padStart(2, '0')}
                </div>

                <h1>{selectedLesson.title}</h1>

                <p>{selectedLesson.description}</p>
              </div>

              <div className="courses-welcome-icon">
                <BookOpen size={76} />
              </div>
            </section>

            <section
              style={{
                background: '#151d30',
                border: '1px solid #303957',
                borderRadius: 16,
                padding: '28px',
                marginTop: 28
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                <BookMarked size={23} color="#a99aff" />
                <h2 style={{ margin: 0, color: '#ffffff' }}>
                  Теоретический материал
                </h2>
              </div>

              {selectedLesson.content ? (
                <MarkdownContent content={selectedLesson.content} />
              ) : (
                <p style={{ color: '#aeb8d0', lineHeight: 1.7 }}>
                  Теоретический материал для этого урока пока готовится.
                </p>
              )}
            </section>

            <section
              style={{
                marginTop: 28,
                padding: 26,
                borderRadius: 16,
                background: '#1b2340',
                border: '1px solid #5547a6'
              }}
            >
              <QuizSection lessonId={selectedLesson.id} />
              <h2 style={{ color: '#ffffff', marginTop: 0 }}>
                Закрепим знания на практике?
              </h2>

              <p style={{ color: '#b9c2da', lineHeight: 1.7 }}>
                Теперь, когда ты изучил теорию, попробуй решить
                практические задания по теме «{selectedLesson.title}».
              </p>

              <Link
                to={trainerUrl}
                className="courses-open-button"
                style={{ marginTop: 12 }}
              >
                <Play size={17} />
                Перейти к заданиям
                <ChevronRight size={17} />
              </Link>
            </section>
          </>
        ) : lessonId ? (
          <div className="courses-state">
            <AlertCircle size={35} />
            <h3>Урок не найден</h3>
            <p>Возможно, этот урок был удалён или стал недоступен.</p>
            <Link to={lessonsUrl} className="courses-open-button">
              <ArrowLeft size={17} />
              Вернуться к урокам
            </Link>
          </div>
        ) : (
          <>
            <section className="welcome-section courses-welcome">
              <div className="welcome-text">
                <div className="eyebrow">SQL TRAINER</div>
                <h1>📖 Учебные уроки</h1>
                <p>
                  Изучай SQL шаг за шагом. Сначала теория,
                  затем практика и закрепление знаний.
                </p>
              </div>

              <div className="courses-welcome-icon">
                <BookOpen size={76} />
              </div>
            </section>

            <div className="courses-heading">
              <div>
                <h2>Список уроков</h2>
                <p>Выбери тему, чтобы изучить теорию</p>
              </div>

              <span className="courses-count">
                {lessons.length} уроков
              </span>
            </div>

            <div style={{ marginBottom: 25 }}>
              <Link to="/courses" className="courses-open-button">
                <ArrowLeft size={17} />
                Вернуться к курсам
              </Link>
            </div>

            {lessons.length === 0 ? (
              <div className="courses-state">
                <BookMarked size={42} />
                <h3>Пока нет доступных уроков</h3>
                <p>Уроки появятся здесь после добавления в курс.</p>
              </div>
            ) : (
              <div className="courses-cards-grid">
                {lessons.map((lesson, index) => (
                  <article className="courses-card" key={lesson.id}>
                    <div className="courses-card-top">
                      <div className="courses-card-icon">
                        <BookOpen size={28} />
                      </div>

                      <span className="courses-card-number">
                        УРОК {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>

                    <div className="courses-card-body">
                      <h3>{lesson.title}</h3>

                      <p>
                        {lesson.description ||
                          'Изучи новую тему SQL и закрепи знания на практике.'}
                      </p>
                    </div>

                    <div className="courses-card-info">
                      <span>
                        <GraduationCap size={15} />
                        {getLevel(lesson.level)}
                      </span>

                      <span>
                        <Clock size={15} />
                        В своём темпе
                      </span>
                    </div>

                    <div className="courses-card-footer">
                      <Link
                        to={`${lessonsUrl}${courseId ? '&' : '?'}lesson_id=${lesson.id}`}
                        className="courses-open-button"
                      >
                        <BookOpen size={16} />
                        Изучить тему
                        <ChevronRight size={16} />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default Lessons
