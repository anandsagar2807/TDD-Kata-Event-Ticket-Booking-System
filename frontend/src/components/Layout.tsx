import { useState } from 'react';
import { MenuIcon, TicketIcon } from './Icons';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-indigo-500/15 text-indigo-200' : 'text-slate-300 hover:bg-white/5 hover:text-white'
  }`;

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-500 shadow-glow">
              <TicketIcon className="h-5 w-5 text-white" />
            </span>
            <span>
              Ticket<span className="text-indigo-400">Flow</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            <NavLink to="/" end className={navLinkClass}>
              Events
            </NavLink>
            {user && (
              <NavLink to="/bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
            )}
            {user?.isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <span className="text-sm text-slate-300">
                  Hi, <span className="font-semibold text-white">{user.name.split(' ')[0]}</span>
                </span>
                <button type="button" className="btn-secondary" onClick={handleLogout}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary">
                  Create account
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            className="btn-secondary px-2.5 md:hidden"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <MenuIcon className="h-5 w-5" />
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-white/10 px-4 pb-4 pt-2 md:hidden animate-fade-in">
            <div className="flex flex-col gap-1">
              <NavLink to="/" end className={navLinkClass} onClick={() => setMenuOpen(false)}>
                Events
              </NavLink>
              {user && (
                <NavLink to="/bookings" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  My Bookings
                </NavLink>
              )}
              {user?.isAdmin && (
                <NavLink to="/admin" className={navLinkClass} onClick={() => setMenuOpen(false)}>
                  Admin
                </NavLink>
              )}
              <div className="mt-2 flex gap-2">
                {user ? (
                  <button type="button" className="btn-secondary flex-1" onClick={handleLogout}>
                    Sign out
                  </button>
                ) : (
                  <>
                    <Link to="/login" className="btn-secondary flex-1" onClick={() => setMenuOpen(false)}>
                      Sign in
                    </Link>
                    <Link to="/register" className="btn-primary flex-1" onClick={() => setMenuOpen(false)}>
                      Register
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      <footer className="border-t border-white/10 py-6 text-center text-xs text-slate-500">
        TicketFlow · Built with React, Express & Supabase
      </footer>
    </div>
  );
}
