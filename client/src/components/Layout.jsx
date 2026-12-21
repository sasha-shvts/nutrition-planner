import { Link, Outlet } from 'react-router-dom';

export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-emerald-50 text-slate-800">
      <header className="bg-emerald-700 text-white">
        <div className="mx-auto max-w-5xl px-4 py-4">
          <Link to="/" className="text-lg font-semibold">
            Планувальник харчування
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="px-4 py-4 text-center text-sm text-slate-500">
        Система допомагає планувати меню і не замінює консультацію лікаря.
      </footer>
    </div>
  );
}
