
import { NavLink } from 'react-router-dom'
import {
  BookOpen,
  GraduationCap,
  Code2,
  Trophy,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../AuthContext'

function Sidebar() {
  const { user } = useAuth()

  const getNavClass = ({ isActive }) =>
    `nav-item${isActive ? ' active' : ''}`

  return (
    <aside className="sidebar">
      <div className="logo">
        <div className="logo-icon">S</div>
        <div className="logo-name">
          SQL <span>TRAINER</span>
        </div>
      </div>

      <div className="menu-label">ОБУЧЕНИЕ</div>

      <nav className="nav-menu">
        <NavLink to="/" end className={getNavClass}>
          <BookOpen size={18} />
          Главная
        </NavLink>

        <NavLink to="/courses" className={getNavClass}>
          <GraduationCap size={18} />
          Курсы
        </NavLink>

        <NavLink to="/trainer" className={getNavClass}>
          <Code2 size={18} />
          Практика SQL
        </NavLink>

        <NavLink to="/profile" className={getNavClass}>
          <Trophy size={18} />
          Мой прогресс
        </NavLink>

        {user?.role === 'admin' && (
          <>
            <div className="menu-label admin-menu-label">
              УПРАВЛЕНИЕ
            </div>

            <NavLink to="/admin" className={getNavClass}>
              <ShieldCheck size={18} />
              Админ-панель
            </NavLink>
          </>
        )}
      </nav>

      <div className="sidebar-bottom">
        <Code2 size={23} color="#a99aff" />
        <p>
          Учись писать SQL-запросы, выполняй задания
          и совершенствуй свои навыки каждый день!
        </p>
      </div>
    </aside>
  )
}

export default Sidebar
