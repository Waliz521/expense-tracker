import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Wallet, LogOut, Menu, X, LayoutDashboard, LineChart } from 'lucide-react';
import { MonthPicker } from './MonthPicker';
import { ThemeToggle } from './ThemeToggle';
import { CurrencySelect } from './CurrencySelect';
import { useAuthOptional } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { FirstLoginDataNotice } from './FirstLoginDataNotice';

interface LayoutProps {
  children: React.ReactNode;
  activeNav?: 'dashboard' | 'insights';
  year?: number;
  month?: number;
  onMonthChange?: (year: number, month: number) => void;
}

export function Layout({ children, activeNav: _activeNav = 'dashboard', year, month, onMonthChange }: LayoutProps) {
  const auth = useAuthOptional();
  const showSignOut = isSupabaseConfigured && auth?.user;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const showMonthPicker = year != null && month != null && onMonthChange != null;

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-accent/10 text-accent dark:bg-accent/20'
        : 'text-surface-600 hover:bg-surface-100 dark:text-surface-400 dark:hover:bg-surface-800'
    }`;

  const navControls = (
    <>
      <nav className="flex items-center gap-1 rounded-xl border border-surface-200 bg-surface-50 p-1 dark:border-surface-700 dark:bg-surface-800">
        <NavLink to="/" end className={navLinkClass}>
          <LayoutDashboard className="h-4 w-4 shrink-0" />
          <span className="hidden lg:inline">Dashboard</span>
        </NavLink>
        <NavLink to="/insights" className={navLinkClass}>
          <LineChart className="h-4 w-4 shrink-0" />
          <span className="hidden lg:inline">Insights</span>
        </NavLink>
      </nav>
      {showMonthPicker && <MonthPicker year={year} month={month} onMonthChange={onMonthChange} />}
      <CurrencySelect />
      <ThemeToggle />
      {showSignOut && (
        <button
          type="button"
          onClick={() => auth?.signOut()}
          className="flex items-center gap-2 rounded-xl border border-surface-200 bg-white px-3 py-2 text-sm font-medium text-surface-700 transition hover:bg-surface-50 dark:border-surface-800 dark:bg-surface-800 dark:text-surface-300 dark:hover:bg-surface-700"
          title="Sign out"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-surface-100 dark:bg-surface-900 font-sans text-surface-900 dark:text-surface-100">
      <header className="sticky top-0 z-10 border-b border-surface-200 bg-white/90 backdrop-blur dark:border-surface-800 dark:bg-surface-900/90">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="flex items-center gap-3 transition hover:opacity-90">
              <div className="rounded-xl bg-accent p-2.5 text-white shadow-lg shadow-accent/20">
                <Wallet className="h-7 w-7" />
              </div>
              <h1 className="font-display text-xl font-bold tracking-tight text-surface-900 dark:text-white sm:text-2xl">
                Expense Tracking
              </h1>
            </Link>
            <div className="hidden flex-wrap items-center gap-3 md:flex">{navControls}</div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="flex rounded-lg p-2 text-surface-600 hover:bg-surface-100 dark:text-surface-400 dark:hover:bg-surface-800 md:hidden"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
          {mobileMenuOpen && (
            <nav className="mt-3 flex flex-col gap-3 rounded-xl border border-surface-200 bg-surface-50 p-4 dark:border-surface-800 dark:bg-surface-800 md:hidden">
              <div className="flex justify-center gap-2">
                <NavLink
                  to="/"
                  end
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ${
                      isActive ? 'bg-accent text-white' : 'bg-white dark:bg-surface-900'
                    }`
                  }
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </NavLink>
                <NavLink
                  to="/insights"
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium ${
                      isActive ? 'bg-accent text-white' : 'bg-white dark:bg-surface-900'
                    }`
                  }
                >
                  <LineChart className="h-4 w-4" />
                  Insights
                </NavLink>
              </div>
              {showMonthPicker && (
                <div className="flex flex-col gap-2">
                  <span className="text-center text-xs font-semibold uppercase tracking-wider text-surface-500">Month</span>
                  <div className="flex justify-center">
                    <MonthPicker year={year} month={month} onMonthChange={onMonthChange} />
                  </div>
                </div>
              )}
              <div className="flex flex-col gap-2">
                <span className="text-center text-xs font-semibold uppercase tracking-wider text-surface-500">Currency</span>
                <div className="flex justify-center">
                  <CurrencySelect />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-center text-xs font-semibold uppercase tracking-wider text-surface-500">Theme</span>
                <div className="flex items-center justify-center gap-3">
                  <ThemeToggle />
                  {showSignOut && (
                    <button
                      type="button"
                      onClick={() => {
                        auth?.signOut();
                        setMobileMenuOpen(false);
                      }}
                      className="flex items-center justify-center gap-2 rounded-xl border border-surface-200 bg-white px-4 py-2.5 text-sm font-medium text-surface-700 dark:border-surface-700 dark:bg-surface-900 dark:text-surface-300"
                    >
                      <LogOut className="h-4 w-4 shrink-0" />
                      Sign out
                    </button>
                  )}
                </div>
              </div>
            </nav>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <FirstLoginDataNotice />
        {children}
      </main>
    </div>
  );
}
