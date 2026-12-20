
const API_URL = '/api'

// Универсальная функция для отправки запросов
async function request(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      data?.detail || data?.message || `Ошибка сервера: ${response.status}`
    )
  }

  return data
}

// Авторизация и регистрация
export const authAPI = {
  register: (email, password) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  login: (email, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  logout: () =>
    request('/auth/logout', {
      method: 'POST',
    }),

  me: () =>
    request('/auth/me'),
}

// Курсы
export const coursesAPI = {
  getAll: () =>
    request('/courses'),
}

// Уроки
export const lessonsAPI = {
  getAll: (courseId) => {
    const query = courseId
      ? `?course_id=${encodeURIComponent(courseId)}`
      : ''

    return request(`/lessons${query}`)
  },

  complete: (lessonId) =>
    request(`/lessons/${lessonId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ is_completed: true }),
    }),
}

// Практические задания
export const exercisesAPI = {
  getAll: (lessonId) => {
    const query = lessonId
      ? `?lesson_id=${encodeURIComponent(lessonId)}`
      : ''

    return request(`/exercises${query}`)
  },

  run: (exerciseId, query) =>
    request(`/exercises/${exerciseId}/run`, {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),

  check: (exerciseId, query) =>
    request(`/exercises/${exerciseId}/check`, {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),
}

// История попыток
export const attemptsAPI = {
  getAll: (exerciseId) => {
    const query = exerciseId
      ? `?exercise_id=${encodeURIComponent(exerciseId)}`
      : ''

    return request(`/attempts${query}`)
  },
}

// Прогресс обучения
export const progressAPI = {
  get: () =>
    request('/progress'),
}

// Время обучения
export const studyTimeAPI = {
  get: () =>
    request('/study-time'),

  add: (seconds) =>
    request('/study-time/add', {
      method: 'POST',
      body: JSON.stringify({ seconds }),
    }),
}



// Администрирование
export const adminAPI = {
  // Ученики
  getStudents: () =>
    request('/admin/students'),

  // Курсы
  getCourses: () =>
    request('/admin/courses'),

  createCourse: (data) =>
    request('/courses', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateCourse: (courseId, data) =>
    request(`/admin/courses/${courseId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Уроки
  getLessons: (courseId) => {
    const query = courseId
      ? `?course_id=${encodeURIComponent(courseId)}`
      : ''

    return request(`/admin/lessons${query}`)
  },

  createLesson: (data) =>
    request('/lessons', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateLesson: (lessonId, data) =>
    request(`/admin/lessons/${lessonId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Практические SQL-задания
  getExercises: (lessonId) => {
    const query = lessonId
      ? `?lesson_id=${encodeURIComponent(lessonId)}`
      : ''

    return request(`/admin/exercises${query}`)
  },

  createExercise: (data) =>
    request('/admin/exercises', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateExercise: (exerciseId, data) =>
    request(`/admin/exercises/${exerciseId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Вопросы тестов
  getQuizQuestions: (lessonId) => {
    const query = lessonId
      ? `?lesson_id=${encodeURIComponent(lessonId)}`
      : ''

    return request(`/admin/quiz/questions${query}`)
  },

  createQuizQuestion: (data) =>
    request('/quiz/questions', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateQuizQuestion: (questionId, data) =>
    request(`/admin/quiz/questions/${questionId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
}


// Тестирование
export const quizAPI = {
  getQuestions: (lessonId) =>
    request(`/lessons/${lessonId}/quiz`),

  submit: (lessonId, answers) =>
    request(`/lessons/${lessonId}/quiz/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),

  getHistory: (lessonId) => {
    const query = lessonId
      ? `?lesson_id=${encodeURIComponent(lessonId)}`
      : ''

    return request(`/quiz/attempts${query}`)
  },
}
