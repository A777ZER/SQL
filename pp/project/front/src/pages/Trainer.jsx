import Sidebar from '../components/Sidebar'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  BookOpen,
  GraduationCap,
  Code2,
  Trophy,
  Play,
  CheckCircle,
  RotateCcw,
  Database,
  Loader,
  AlertCircle,
  Table2
} from 'lucide-react'

import CodeMirror from '@uiw/react-codemirror'
import { sql } from '@codemirror/lang-sql'

import { exercisesAPI } from '../services/api'

// ============================================================
// ПРИМЕРЫ ИСХОДНЫХ ДАННЫХ ДЛЯ УПРАЖНЕНИЙ
// ============================================================

const PREVIEW_DATA = {
  'select-students': {
    tables: [{
      name: 'students',
      description: 'Таблица студентов',
      columns: ['id', 'first_name', 'last_name', 'age', 'city'],
      rows: [
        [1, 'Ivan', 'Petrov', 20, 'Moscow'],
        [2, 'Anna', 'Sidorova', 22, 'London'],
        [3, 'Petr', 'Ivanov', 19, 'Berlin'],
        [4, 'Maria', 'Smirnova', 21, 'Paris'],
        [5, 'Alex', 'Brown', 23, 'London']
      ]
    }]
  },

  'first-select-exercise': {
    tables: [{
      name: 'students',
      description: 'Таблица студентов',
      columns: ['id', 'first_name', 'last_name', 'age', 'city'],
      rows: [
        [1, 'Ivan', 'Petrov', 20, 'Moscow'],
        [2, 'Anna', 'Sidorova', 22, 'London'],
        [3, 'Petr', 'Ivanov', 19, 'Berlin'],
        [4, 'Maria', 'Smirnova', 21, 'Paris'],
        [5, 'Alex', 'Brown', 23, 'London']
      ]
    }]
  },

  'select-all-columns': {
    tables: [{
      name: 'students',
      description: 'Таблица студентов',
      columns: ['id', 'first_name', 'last_name', 'age', 'city'],
      rows: [
        [1, 'Ivan', 'Petrov', 20, 'Moscow'],
        [2, 'Anna', 'Sidorova', 22, 'London'],
        [3, 'Petr', 'Ivanov', 19, 'Berlin'],
        [4, 'Maria', 'Smirnova', 21, 'Paris'],
        [5, 'Alex', 'Brown', 23, 'London']
      ]
    }]
  },

  'distinct-cities': {
    tables: [{
      name: 'students',
      description: 'Таблица студентов',
      columns: ['id', 'first_name', 'last_name', 'age', 'city'],
      rows: [
        [1, 'Ivan', 'Petrov', 20, 'Moscow'],
        [2, 'Anna', 'Sidorova', 22, 'London'],
        [3, 'Petr', 'Ivanov', 19, 'Berlin'],
        [4, 'Maria', 'Smirnova', 21, 'Paris'],
        [5, 'Alex', 'Brown', 23, 'London']
      ]
    }]
  },

  'filter-by-age': {
    tables: [{
      name: 'students',
      description: 'Таблица студентов',
      columns: ['id', 'first_name', 'last_name', 'age', 'city'],
      rows: [
        [1, 'Ivan', 'Petrov', 20, 'Moscow'],
        [2, 'Anna', 'Sidorova', 22, 'London'],
        [3, 'Petr', 'Ivanov', 19, 'Berlin'],
        [4, 'Maria', 'Smirnova', 21, 'Paris'],
        [5, 'Alex', 'Brown', 23, 'London']
      ]
    }]
  },

  'filter-with-and-or': {
    tables: [{
      name: 'students',
      description: 'Таблица студентов',
      columns: ['id', 'first_name', 'last_name', 'age', 'city'],
      rows: [
        [1, 'Ivan', 'Petrov', 20, 'Moscow'],
        [2, 'Anna', 'Sidorova', 22, 'London'],
        [3, 'Petr', 'Ivanov', 19, 'Berlin'],
        [4, 'Maria', 'Smirnova', 21, 'Paris'],
        [5, 'Alex', 'Brown', 23, 'London']
      ]
    }]
  },

  'sort-by-age': {
    tables: [{
      name: 'students',
      description: 'Таблица студентов',
      columns: ['id', 'first_name', 'age'],
      rows: [
        [1, 'Ivan', 20],
        [2, 'Anna', 22],
        [3, 'Petr', 19],
        [4, 'Maria', 21],
        [5, 'Alex', 23]
      ]
    }]
  },

  'limit-results': {
    tables: [{
      name: 'students',
      description: 'Таблица студентов',
      columns: ['id', 'first_name', 'age'],
      rows: [
        [1, 'Ivan', 20],
        [2, 'Anna', 22],
        [3, 'Petr', 19],
        [4, 'Maria', 21],
        [5, 'Alex', 23]
      ]
    }]
  },

  'count-students': {
    tables: [{
      name: 'students',
      description: 'Таблица студентов',
      columns: ['id', 'first_name', 'city'],
      rows: [
        [1, 'Ivan', 'Moscow'],
        [2, 'Anna', 'London'],
        [3, 'Petr', 'Berlin'],
        [4, 'Maria', 'Paris'],
        [5, 'Alex', 'London']
      ]
    }]
  },

  'group-by-city': {
    tables: [{
      name: 'students',
      description: 'Таблица студентов',
      columns: ['id', 'first_name', 'city'],
      rows: [
        [1, 'Ivan', 'Moscow'],
        [2, 'Anna', 'London'],
        [3, 'Petr', 'Berlin'],
        [4, 'Maria', 'Paris'],
        [5, 'Alex', 'London']
      ]
    }]
  },

  'students-courses-join': {
    tables: [
      {
        name: 'students',
        description: 'Студенты и их курсы',
        columns: ['id', 'first_name', 'course_id'],
        rows: [
          [1, 'Ivan', 1],
          [2, 'Anna', 2],
          [3, 'Petr', 1],
          [4, 'Maria', 3],
          [5, 'Alex', 2]
        ]
      },
      {
        name: 'courses',
        description: 'Список курсов',
        columns: ['id', 'title'],
        rows: [
          [1, 'SQL Basics'],
          [2, 'Python Basics'],
          [3, 'Web Development']
        ]
      }
    ]
  }
}

// ============================================================
// СТИЛИ ПРЕДПРОСМОТРА
// ============================================================

const previewStyles = {
  container: {
    marginBottom: 26,
    padding: 20,
    background: '#111827',
    border: '1px solid #303c56',
    borderRadius: 16,
    overflow: 'hidden'
  },
  heading: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    marginBottom: 7,
    color: '#f1f5f9',
    fontSize: 18,
    fontWeight: 700
  },
  subtitle: {
    margin: '0 0 20px',
    color: '#94a3b8',
    fontSize: 13,
    lineHeight: 1.5
  },
  tableCard: {
    marginTop: 16,
    overflow: 'hidden',
    border: '1px solid #34415d',
    borderRadius: 11,
    background: '#172033'
  },
  tableHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    padding: '12px 15px',
    background: '#202944',
    borderBottom: '1px solid #34415d'
  },
  tableName: {
    color: '#c4b5fd',
    fontSize: 14,
    fontWeight: 700
  },
  tableCount: {
    color: '#94a3b8',
    fontSize: 12
  },
  tableWrapper: {
    overflowX: 'auto'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    textAlign: 'left',
    whiteSpace: 'nowrap'
  },
  th: {
    padding: '11px 15px',
    color: '#a99aff',
    background: '#1b263b',
    fontSize: 12,
    fontWeight: 700,
    borderBottom: '1px solid #34415d'
  },
  td: {
    padding: '11px 15px',
    color: '#dbe4f3',
    fontSize: 13,
    borderBottom: '1px solid #293650'
  },
  footer: {
    padding: '10px 15px',
    color: '#94a3b8',
    fontSize: 12,
    borderTop: '1px solid #34415d'
  }
}

// ============================================================
// КОМПОНЕНТ ПРЕДПРОСМОТРА ТАБЛИЦЫ
// ============================================================

function PreviewTable({ table }) {
  return (
    <div style={previewStyles.tableCard}>
      <div style={previewStyles.tableHeader}>
        <div>
          <div style={previewStyles.tableName}>
            <Database
              size={14}
              style={{
                display: 'inline',
                verticalAlign: 'middle',
                marginRight: 7
              }}
            />
            {table.name}
          </div>

          <div
            style={{
              color: '#94a3b8',
              fontSize: 11,
              marginTop: 4
            }}
          >
            {table.description}
          </div>
        </div>

        <span style={previewStyles.tableCount}>
          {table.rows.length} записей
        </span>
      </div>

      <div style={previewStyles.tableWrapper}>
        <table style={previewStyles.table}>
          <thead>
            <tr>
              {table.columns.map(column => (
                <th key={column} style={previewStyles.th}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {table.rows.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((cell, cellIndex) => (
                  <td
                    key={cellIndex}
                    style={{
                      ...previewStyles.td,
                      borderBottom:
                        rowIndex === table.rows.length - 1
                          ? 'none'
                          : previewStyles.td.borderBottom
                    }}
                  >
                    {cell === null ? 'NULL' : String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={previewStyles.footer}>
        Структура таблицы: {table.columns.join(', ')}
      </div>
    </div>
  )
}

// ============================================================
// ОСНОВНОЙ ТРЕНАЖЁР
// ============================================================

function Trainer() {
  const [searchParams] = useSearchParams()
  const lessonId = searchParams.get('lesson_id')

  const [exercises, setExercises] = useState([])
  const [selectedId, setSelectedId] = useState('')
  const [query, setQuery] = useState('')
  const [result, setResult] = useState(null)
  const [checkResult, setCheckResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')

  // Загружаем задания. Если lesson_id указан — только задания этого урока.
  useEffect(() => {
    let cancelled = false

    async function loadExercises() {
      try {
        setLoading(true)
        setError('')
        setExercises([])
        setSelectedId('')
        setQuery('')
        setResult(null)
        setCheckResult(null)

        const data = await exercisesAPI.getAll(
          lessonId || undefined
        )

        if (cancelled) return

        const exercisesList = Array.isArray(data) ? data : []

        setExercises(exercisesList)

        if (exercisesList.length > 0) {
          setSelectedId(String(exercisesList[0].id))
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Не удалось загрузить задания')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadExercises()

    return () => {
      cancelled = true
    }
  }, [lessonId])

  const selectedExercise = exercises.find(
    exercise => String(exercise.id) === selectedId
  )
  const currentIndex = exercises.findIndex(
    exercise => String(exercise.id) === selectedId
  )

  const nextExercise = exercises[currentIndex + 1]

  const previewData = selectedExercise
  ? PREVIEW_DATA[selectedExercise.slug] ||
    (
      selectedExercise.slug === 'introduction-first-query'
        ? PREVIEW_DATA['select-students']
        : null
    )
  : null

  function selectExercise(id) {
    setSelectedId(String(id))
    setQuery('')
    setResult(null)
    setCheckResult(null)
    setError('')
  }

  async function runQuery() {
    if (!selectedId) return

    if (!query.trim()) {
      setError('Сначала введи SQL-запрос.')
      return
    }

    setActionLoading(true)
    setError('')
    setResult(null)
    setCheckResult(null)

    try {
      const data = await exercisesAPI.run(Number(selectedId), query)
      setResult(data)
    } catch (err) {
      setError(err.message || 'Ошибка выполнения запроса')
    } finally {
      setActionLoading(false)
    }
  }

  async function checkQuery() {
    if (!selectedId) return

    if (!query.trim()) {
      setError('Сначала введи SQL-запрос.')
      return
    }

    setActionLoading(true)
    setError('')
    setResult(null)
    setCheckResult(null)

    try {
      const data = await exercisesAPI.check(Number(selectedId), query)
      setCheckResult(data)
      setResult(data)
    } catch (err) {
      setError(err.message || 'Ошибка проверки решения')
    } finally {
      setActionLoading(false)
    }
  }

  function resetQuery() {
    setQuery('')
    setResult(null)
    setCheckResult(null)
    setError('')
  }

  return (
    <div className="app-layout trainer-layout">
      <Sidebar />

      <main className="main-content trainer-content">
        <div className="breadcrumb">
          SQL Trainer / Практика SQL
        </div>

        <section className="welcome-section trainer-welcome">
          <div className="welcome-text">
            <div className="eyebrow">SQL TRAINER</div>
            <h1>💻 Практика SQL</h1>
            <p>
              Пиши SQL-запросы, запускай их и проверяй свои решения.
            </p>
          </div>
        </section>

        <div className="trainer-section-heading">
          <div>
            <h2>Практические задания</h2>
            <p>Выбери задание и напиши свой SQL-запрос</p>
          </div>

          <span>{exercises.length} заданий</span>
        </div>

        {loading ? (
          <div className="trainer-message">
            <Loader size={22} />
            Загружаем задания...
          </div>
        ) : exercises.length === 0 ? (
          <div className="trainer-empty">
            <Database size={35} />
            <h3>Пока нет доступных заданий</h3>
            <p>
              {lessonId
                ? 'Для этого урока пока нет практических заданий.'
                : 'Задания появятся здесь после добавления их в базу данных.'}
            </p>
          </div>
        ) : (
          <div className="trainer-workspace">
            <section className="trainer-task-panel">
              <div className="trainer-panel-heading">
                <h3>Список заданий</h3>
              </div>

              <div className="trainer-exercise-list">
                {exercises.map((exercise, index) => (
                  <button
                    key={exercise.id}
                    className={`trainer-exercise-item ${
                      selectedId === String(exercise.id) ? 'active' : ''
                    }`}
                    onClick={() => selectExercise(exercise.id)}
                  >
                    <span className="trainer-exercise-number">
                      {index + 1}
                    </span>

                    <span className="trainer-exercise-text">
                      <strong>{exercise.title}</strong>
                      <small>{exercise.slug}</small>
                    </span>
                  </button>
                ))}
              </div>
            </section>

            <section className="trainer-editor-panel">
              {selectedExercise && (
                <>
                  <div className="trainer-task-description">
                    <div className="trainer-task-label">
                      ТЕКУЩЕЕ ЗАДАНИЕ
                    </div>

                    <h3>{selectedExercise.title}</h3>
                    <p>{selectedExercise.description}</p>
                  </div>

                  {previewData && (
                    <section style={previewStyles.container}>
                      <div style={previewStyles.heading}>
                        <Table2 size={20} color="#a99aff" />
                        Данные для задания
                      </div>

                      <p style={previewStyles.subtitle}>
                        Ниже представлены исходные таблицы, с которыми
                        ты будешь работать в этом упражнении.
                      </p>

                      {previewData.tables.map(table => (
                        <PreviewTable
                          key={table.name}
                          table={table}
                        />
                      ))}

                      <div
                        style={{
                          marginTop: 16,
                          padding: '10px 12px',
                          background: '#202944',
                          borderRadius: 8,
                          color: '#b8c5dd',
                          fontSize: 12,
                          lineHeight: 1.5
                        }}
                      >
                        <Database
                          size={14}
                          style={{
                            display: 'inline',
                            verticalAlign: 'middle',
                            marginRight: 6
                          }}
                        />
                        Используй эти названия таблиц и столбцов
                        при написании SQL-запроса.
                      </div>
                    </section>
                  )}

                  {!previewData && (
                    <div className="trainer-message">
                      <Database size={18} />
                      Предпросмотр исходных таблиц для этого задания пока
                      не добавлен. Можно использовать SQL-редактор.
                    </div>
                  )}

                  <div className="trainer-editor-heading">
                    <div>
                      <Code2 size={18} />
                      <strong>SQL-редактор</strong>
                    </div>

                    <button
                      className="trainer-reset-button"
                      onClick={resetQuery}
                    >
                      <RotateCcw size={15} />
                      Очистить
                    </button>
                  </div>

                  <div className="trainer-code-editor">
                    <CodeMirror
                      value={query}
                      height="240px"
                      extensions={[sql()]}
                      theme="dark"
                      onChange={value => setQuery(value)}
                      placeholder="Напиши свой SQL-запрос здесь..."
                      basicSetup={{
                        lineNumbers: true,
                        highlightActiveLine: true,
                        autocompletion: true
                      }}
                    />
                  </div>

                  <div className="trainer-actions">
                    <button
                      className="trainer-run-button"
                      onClick={runQuery}
                      disabled={actionLoading}
                    >
                      <Play size={17} />
                      Выполнить
                    </button>

                    <button
                      className="trainer-check-button"
                      onClick={checkQuery}
                      disabled={actionLoading}
                    >
                      <CheckCircle size={17} />
                      Проверить решение
                    </button>
                  </div>

                  {actionLoading && (
                    <div className="trainer-message">
                      <Loader size={18} />
                      Выполняем запрос...
                    </div>
                  )}

                  {error && (
                    <div className="trainer-error">
                      <AlertCircle size={19} />
                      {error}
                    </div>
                  )}

                  {checkResult && (
                    <div
                      className={`trainer-check-result ${
                        checkResult.is_correct ? 'correct' : 'incorrect'
                      }`}
                    >
                      {checkResult.is_correct
                        ? <CheckCircle size={20} />
                        : <AlertCircle size={20} />}

                      <strong>{checkResult.message}</strong>
                    </div>
                  )}
                  {checkResult?.is_correct && nextExercise && (
                    <button
                      className="trainer-check-button"
                      onClick={() => selectExercise(nextExercise.id)}
                    >
                      Следующее задание →
                    </button>
                  )}

                  {checkResult?.is_correct && !nextExercise && (
                    <div className="trainer-check-result correct">
                      <CheckCircle size={20} />
                      <strong>Поздравляем! Все задания завершены!</strong>
                    </div>
                  )}

                  {result && (
                    <div className="trainer-result">
                      <div className="trainer-result-heading">
                        <h3>Результат выполнения</h3>

                        <span>
                          {result.success === false
                            ? 'Ошибка'
                            : `${result.rows?.length ?? 0} строк`}
                        </span>
                      </div>

                      {result.message && (
                        <p className="trainer-result-message">
                          {result.message}
                        </p>
                      )}

                      {result.columns?.length > 0 && (
                        <div className="trainer-table-wrapper">
                          <table className="trainer-result-table">
                            <thead>
                              <tr>
                                {result.columns.map((column, index) => (
                                  <th key={index}>{column}</th>
                                ))}
                              </tr>
                            </thead>

                            <tbody>
                              {(result.rows || []).map((row, rowIndex) => (
                                <tr key={rowIndex}>
                                  {row.map((cell, cellIndex) => (
                                    <td key={cellIndex}>
                                      {cell === null
                                        ? 'NULL'
                                        : String(cell)}
                                    </td>
                                  ))}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {result.success === false && !result.message && (
                        <p>Не удалось выполнить запрос.</p>
                      )}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  )
}

export default Trainer
