
import { useEffect, useState } from 'react'
import { quizAPI } from '../services/api'

const panelStyle = {
  background: '#151d30',
  border: '1px solid #303957',
  borderRadius: 16,
  padding: 24,
  marginTop: 28,
  color: '#ffffff'
}

const buttonStyle = {
  background: '#7563d8',
  color: '#ffffff',
  border: 'none',
  borderRadius: 9,
  padding: '12px 20px',
  cursor: 'pointer',
  fontSize: 15,
  fontWeight: 600
}

function getOptionId(option, index) {
  if (typeof option === 'object' && option !== null) {
    return String(option.id ?? option.value ?? index)
  }
  return String(option)
}

function getOptionText(option) {
  if (typeof option === 'object' && option !== null) {
    return String(option.text ?? option.label ?? option.value ?? option.id)
  }
  return String(option)
}

function QuizSection({ lessonId }) {
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadQuiz() {
      try {
        setLoading(true)
        setError('')
        setResult(null)
        setAnswers({})

        const data = await quizAPI.getQuestions(lessonId)
        setQuestions(Array.isArray(data) ? data : [])
      } catch (err) {
        setError(err.message || 'Не удалось загрузить тест')
      } finally {
        setLoading(false)
      }
    }

    loadQuiz()
  }, [lessonId])

  function updateAnswer(questionId, value) {
    setAnswers(previous => ({
      ...previous,
      [questionId]: value
    }))
  }

  function toggleMultipleAnswer(questionId, optionId) {
    const current = answers[questionId] || []
    const next = current.includes(optionId)
      ? current.filter(item => item !== optionId)
      : [...current, optionId]

    updateAnswer(questionId, next)
  }

  async function submitQuiz() {
    try {
      setSubmitting(true)
      setError('')

      const submittedAnswers = questions.map(question => ({
        question_id: question.id,
        answer_data: answers[question.id]
      }))

      const data = await quizAPI.submit(lessonId, submittedAnswers)
      setResult(data)
    } catch (err) {
      setError(err.message || 'Не удалось отправить ответы')
    } finally {
      setSubmitting(false)
    }
  }

  function restartQuiz() {
    setAnswers({})
    setResult(null)
    setError('')
  }

  if (loading) {
    return (
      <section style={panelStyle}>
        <p style={{ color: '#b9c2da' }}>Загружаем тест...</p>
      </section>
    )
  }

  if (error && questions.length === 0) {
    return (
      <section style={panelStyle}>
        <h2>Проверка знаний</h2>
        <p style={{ color: '#ff9999' }}>{error}</p>
      </section>
    )
  }

  if (questions.length === 0) {
    return (
      <section style={panelStyle}>
        <h2>Проверка знаний</h2>
        <p style={{ color: '#b9c2da' }}>
          Тест для этого урока пока не добавлен.
        </p>
      </section>
    )
  }

  return (
    <section style={panelStyle}>
      <h2 style={{ marginTop: 0 }}>Проверка знаний</h2>

      <p style={{ color: '#b9c2da', lineHeight: 1.6 }}>
        Ответь на вопросы по изученной теме. За каждый правильный ответ
        начисляется один балл.
      </p>

      {result ? (
        <>
          <div
            style={{
              background: '#202b45',
              borderRadius: 12,
              padding: 20,
              marginTop: 20
            }}
          >
            <h3 style={{ marginTop: 0 }}>Результат теста</h3>

            <p style={{ fontSize: 22, fontWeight: 700 }}>
              {result.score} из {result.max_score} баллов
            </p>

            <p style={{ color: '#b9c2da' }}>
              Правильных ответов: {result.correct_count} из {result.total_questions}
            </p>

            <p style={{ color: '#a99aff', fontSize: 24, fontWeight: 700 }}>
              {result.percentage}%
            </p>
          </div>

          <h3 style={{ marginTop: 28 }}>Разбор ответов</h3>

          {result.results.map((item, index) => (
            <div
              key={item.question_id}
              style={{
                borderTop: '1px solid #303957',
                padding: '18px 0'
              }}
            >
              <p style={{ fontWeight: 600 }}>
                {index + 1}. {item.question_text}
              </p>

              <p style={{ color: item.is_correct ? '#70d6a0' : '#ff9999' }}>
                {item.is_correct ? '✓ Правильно' : '✗ Неправильно'}
              </p>

              <p style={{ color: '#b9c2da', fontSize: 14 }}>
                Правильный ответ: {JSON.stringify(item.correct_answer)}
              </p>

              {item.explanation && (
                <p style={{ color: '#b9c2da', lineHeight: 1.6 }}>
                  Объяснение: {item.explanation}
                </p>
              )}
            </div>
          ))}

          <button style={buttonStyle} onClick={restartQuiz}>
            Пройти ещё раз
          </button>
        </>
      ) : (
        <>
          {questions.map((question, index) => (
            <div
              key={question.id}
              style={{
                borderTop: '1px solid #303957',
                padding: '22px 0'
              }}
            >
              <h3 style={{ fontSize: 17 }}>
                {index + 1}. {question.question_text}
              </h3>

              {question.question_type === 'single_choice' && (
                <div>
                  {(question.options || []).map((option, optionIndex) => {
                    const optionId = getOptionId(option, optionIndex)

                    return (
                      <label
                        key={optionId}
                        style={{
                          display: 'flex',
                          gap: 10,
                          alignItems: 'center',
                          padding: '9px 0',
                          color: '#c4cbe0',
                          cursor: 'pointer'
                        }}
                      >
                        <input
                          type="radio"
                          name={`question-${question.id}`}
                          checked={answers[question.id] === optionId}
                          onChange={() => updateAnswer(question.id, optionId)}
                        />
                        {getOptionText(option)}
                      </label>
                    )
                  })}
                </div>
              )}

              {question.question_type === 'multiple_choice' && (
                <div>
                  <p style={{ color: '#aeb8d0', fontSize: 13 }}>
                    Можно выбрать несколько вариантов.
                  </p>

                  {(question.options || []).map((option, optionIndex) => {
                    const optionId = getOptionId(option, optionIndex)
                    const selected = answers[question.id] || []

                    return (
                      <label
                        key={optionId}
                        style={{
                          display: 'flex',
                          gap: 10,
                          alignItems: 'center',
                          padding: '9px 0',
                          color: '#c4cbe0',
                          cursor: 'pointer'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selected.includes(optionId)}
                          onChange={() =>
                            toggleMultipleAnswer(question.id, optionId)
                          }
                        />
                        {getOptionText(option)}
                      </label>
                    )
                  })}
                </div>
              )}

              {question.question_type === 'matching' && (
                <div>
                  {(question.left_items || []).map((left, leftIndex) => {
                    const leftId = getOptionId(left, leftIndex)

                    return (
                      <label
                        key={leftId}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                          marginTop: 14,
                          color: '#c4cbe0'
                        }}
                      >
                        <span>{getOptionText(left)}</span>

                        <select
                          value={answers[question.id]?.[leftId] || ''}
                          onChange={event => {
                            const current = answers[question.id] || {}

                            updateAnswer(question.id, {
                              ...current,
                              [leftId]: event.target.value
                            })
                          }}
                          style={{
                            background: '#0b1020',
                            color: '#ffffff',
                            border: '1px solid #465273',
                            borderRadius: 8,
                            padding: 10
                          }}
                        >
                          <option value="">Выбери соответствие</option>

                          {(question.right_items || []).map((right, rightIndex) => {
                            const rightId = getOptionId(right, rightIndex)

                            return (
                              <option key={rightId} value={rightId}>
                                {getOptionText(right)}
                              </option>
                            )
                          })}
                        </select>
                      </label>
                    )
                  })}
                </div>
              )}
            </div>
          ))}

          {error && (
            <p style={{ color: '#ff9999' }}>{error}</p>
          )}

          <button
            style={{
              ...buttonStyle,
              opacity: submitting ? 0.6 : 1
            }}
            onClick={submitQuiz}
            disabled={submitting}
          >
            {submitting ? 'Проверяем ответы...' : 'Отправить ответы'}
          </button>
        </>
      )}
    </section>
  )
}

export default QuizSection
