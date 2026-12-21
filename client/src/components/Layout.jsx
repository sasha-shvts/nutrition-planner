import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

const linkClass = ({ isActive }) =>
  `rounded-full px-3 py-1.5 ${isActive ? 'bg-white font-medium text-terracotta' : 'hover:text-terracotta'}`;

const links = [
  ['/menu', 'Меню'],
  ['/shopping', 'Покупки'],
  ['/dishes', 'Страви'],
  ['/pantry', 'Комора'],
  ['/profile', 'Профіль'],
];

export default function Layout() {
  const { isLoggedIn, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-cream text-cocoa">
      <header className="border-b border-sand print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4">
          <Link to="/" onClick={() => setOpen(false)} className="text-lg font-semibold text-terracotta-dark">
            Планувальник харчування
          </Link>

          {isLoggedIn ? (
            <>
              {/* На телефоні посилання ховаються під кнопку */}
              <button
                type="button"
                className="cursor-pointer rounded-full border border-sand bg-white px-3 py-1.5 sm:hidden"
                aria-expanded={open}
                aria-label="Меню сайту"
                onClick={() => setOpen(!open)}
              >
                ☰
              </button>
              <nav
                className={`${open ? 'flex' : 'hidden'} w-full flex-col gap-1 text-sm sm:flex sm:w-auto sm:flex-row sm:items-center sm:gap-2`}
              >
                {links.map(([to, label]) => (
                  <NavLink key={to} to={to} className={linkClass} onClick={() => setOpen(false)}>
                    {label}
                  </NavLink>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    logout();
                  }}
                  className="cursor-pointer px-3 py-1.5 text-left hover:text-terracotta"
                >
                  Вийти
                </button>
              </nav>
            </>
          ) : (
            <nav className="text-sm">
              <NavLink to="/login" className={linkClass}>
                Увійти
              </NavLink>
            </nav>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 print:p-0">
        <Outlet />
      </main>

      <footer className="px-4 py-4 text-center text-sm text-cocoa-soft print:hidden">
        Система допомагає планувати меню і не замінює консультацію лікаря.
      </footer>
    </div>
  );
}
