
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Profile from './pages/Profile'
import Trainer from './pages/Trainer'
import Courses from './pages/Courses'
import Lessons from './pages/Lessons'
import Admin from './pages/Admin'

import { AuthProvider } from './AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import StudyTimeTracker from './components/StudyTimeTracker'

function SectionPage({ title, description, icon }) {
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="logo">
          <div className="logo-icon">S</div>
          <div className="logo-name">
            SQL <span>TRAINER</span>
          </div>
        </div>

        <div className="menu-label">ОБУЧЕНИЕ</div>

        <nav className="nav-menu">
          <a href="/" className="nav-item">
            Главная
          </a>
          <a href="/courses" className="nav-item">
            Курсы
          </a>
          <a href="/trainer" className="nav-item">
            Практика SQL
          </a>
          <a href="/profile" className="nav-item">
            Мой прогресс
          </a>
        </nav>
      </aside>

      <main className="main-content">
        <div className="breadcrumb">SQL Trainer / {title}</div>

        <section
          className="welcome-section"
          style={{ marginTop: 35 }}
        >
          <div className="welcome-text">
            <div className="eyebrow">SQL TRAINER</div>
            <h1>
              {icon} {title}
            </h1>
            <p>{description}</p>
          </div>
        </section>

        <div className="course-card">
          <h3>Раздел находится в разработке</h3>
          <p>
            Скоро здесь появятся учебные материалы,
            задания и интерактивные возможности.
          </p>
          <a href="/" className="primary-button">
            Вернуться на главную
          </a>
        </div>
      </main>
    </div>
  )
}

function App() {
  return (
    <AuthProvider>
  <BrowserRouter>
    <StudyTimeTracker />
        <Routes>
          <Route path="/" element={<Home />} />

          <Route element={<ProtectedRoute />}>
            <Route
              path="/courses"
              element={<Courses />}
            />

            <Route
              path="/trainer"
              element={<Trainer />}
            />

            <Route
              path="/profile"
              element={<Profile />}
            />

            <Route
  path="/lessons"
  element={<Lessons />}
/>

            <Route
  path="/admin"
  element={<Admin />}
/>
          </Route>

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
