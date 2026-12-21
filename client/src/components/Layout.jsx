import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

const linkClass = ({ isActive }) =>
  `rounded-full px-3 py-1.5 ${isActive ? 'bg-white font-medium text-terracotta' : 'hover:text-terracotta'}`;

export default function Layout() {
  const { isLoggedIn, logout } = useAuth();

  return (
    <div className="flex min-h-screen flex-col bg-cream text-cocoa">
      <header className="border-b border-sand">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4">
          <Link to="/" className="text-lg font-semibold text-terracotta-dark">
            Планувальник харчування
          </Link>
          <nav className="flex flex-wrap items-center gap-1 text-sm sm:gap-2">
            {isLoggedIn ? (
              <>
                <NavLink to="/menu" className={linkClass}>
                  Меню
                </NavLink>
                <NavLink to="/shopping" className={linkClass}>
                  Покупки
                </NavLink>
                <NavLink to="/dishes" className={linkClass}>
                  Страви
                </NavLink>
                <NavLink to="/pantry" className={linkClass}>
                  Комора
                </NavLink>
                <NavLink to="/profile" className={linkClass}>
                  Профіль
                </NavLink>
                <button type="button" onClick={logout} className="cursor-pointer px-3 py-1.5 hover:text-terracotta">
                  Вийти
                </button>
              </>
            ) : (
              <NavLink to="/login" className={linkClass}>
                Увійти
              </NavLink>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="px-4 py-4 text-center text-sm text-cocoa-soft">
        Система допомагає планувати меню і не замінює консультацію лікаря.
      </footer>
    </div>
  );
}
