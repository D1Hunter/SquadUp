import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  CalendarHeart,
  Compass,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Plus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { UserAvatar } from '../common/UserAvatar';
import { NotificationsDropdown } from '../notifications/NotificationsDropdown';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-indigo-500/20 text-indigo-300'
        : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
    }`;

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link
            to="/"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25">
              <MapPin className="h-4 w-4 text-white" />
            </span>
            <span>
              Squad<span className="text-indigo-400">Up</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              <Compass className="h-4 w-4" />
              Карта івентів
            </NavLink>
            {isAuthenticated && (
              <>
                <NavLink to="/events/my" className={navLinkClass}>
                  <CalendarHeart className="h-4 w-4" />
                  Мої івенти
                </NavLink>
                <NavLink to="/groups" className={navLinkClass}>
                  <Users className="h-4 w-4" />
                  Групи
                </NavLink>
              </>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated && user ? (
            <>
              <Link
                to="/events/new"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm shadow-indigo-500/20 transition hover:bg-indigo-500"
              >
                <Plus className="h-4 w-4" />
                Створити івент
              </Link>

              <NotificationsDropdown />

              <Link
                to="/profile"
                title="Мій профіль"
                className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-1.5 transition hover:border-indigo-500/40 hover:bg-slate-900"
              >
                <UserAvatar
                  avatarUrl={user.avatarUrl}
                  username={user.username}
                  size="sm"
                />
                <span className="max-w-[120px] truncate text-sm font-medium text-slate-200">
                  {user.username}
                </span>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                title="Вийти"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 px-3 py-2 text-sm text-slate-400 transition hover:border-slate-700 hover:bg-slate-900 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
              >
                <LogIn className="h-4 w-4" />
                Увійти
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
              >
                <UserPlus className="h-4 w-4" />
                Реєстрація
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          {isAuthenticated && <NotificationsDropdown />}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
            aria-label="Меню"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-b border-slate-800 bg-slate-950 px-4 pb-4 pt-2 md:hidden">
          <div className="flex flex-col gap-1.5">
            <NavLink
              to="/"
              end
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <Compass className="h-4 w-4" />
              Карта івентів
            </NavLink>
            {isAuthenticated ? (
              <>
                <NavLink
                  to="/events/my"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <CalendarHeart className="h-4 w-4" />
                  Мої івенти
                </NavLink>
                <NavLink
                  to="/groups"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  <Users className="h-4 w-4" />
                  Групи
                </NavLink>
                <Link
                  to="/events/new"
                  onClick={() => setMobileOpen(false)}
                  className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white"
                >
                  <Plus className="h-4 w-4" />
                  Створити івент
                </Link>
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-800 pt-3">
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1 hover:bg-slate-900"
                  >
                    <UserAvatar
                      avatarUrl={user?.avatarUrl}
                      username={user?.username}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {user?.username}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        Редагувати профіль
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-rose-400 hover:bg-rose-500/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Вийти
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-2 flex gap-2 border-t border-slate-800 pt-3">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-xl border border-slate-700 py-2 text-center text-sm font-medium text-slate-200"
                >
                  Увійти
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-xl bg-indigo-600 py-2 text-center text-sm font-medium text-white"
                >
                  Реєстрація
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
