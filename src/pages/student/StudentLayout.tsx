import { Outlet, NavLink, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { NotificationBell } from '../../components/common/NotificationBell';
import { getClassName } from '../../constants/classes';
import { useAuth } from '../../contexts/AuthContext';

const NAV_ITEMS = [
  { to: '/student', label: 'Beranda', icon: 'home', end: true },
  { to: '/student/kelas', label: 'Kelas', icon: 'school', end: false },
  { to: '/student/tasks', label: 'Tugas', icon: 'assignment', end: false },
  { to: '/student/pro', label: 'Materi', icon: 'menu_book', end: false },
  { to: '/student/profile', label: 'Profil', icon: 'person', end: false },
];

export function StudentLayout() {
  const { profile, isProActive } = useAuth();
  const location = useLocation();

  // Detail pages render Stitch's minimal contextual top bar (arrow_back + title + notifications)
  const isDetailPage =
    (location.pathname.startsWith('/student/tasks/') && location.pathname !== '/student/tasks') ||
    (location.pathname.startsWith('/student/kelas/') && location.pathname !== '/student/kelas');

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface font-body antialiased">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-light-surface pb-24 sm:shadow-[0_0_50px_rgba(20,20,24,0.05)]">
        {/* Global Organic Curved Top App Bar */}
        {!isDetailPage && (
          <header className="pt-safe relative flex items-start justify-between overflow-hidden bg-light-surface px-screen-x pt-lg pb-md">
            {/* Organic Mint Sage & Deep Lavender Corner Shapes */}
            <svg
              viewBox="0 0 160 110"
              className="pointer-events-none absolute top-0 right-0 h-24 w-36"
              aria-hidden="true"
            >
              <path
                d="M24,0 L160,0 L160,104 C132,96 106,92 84,82 C54,68 48,28 24,0 Z"
                className="text-accent-sage"
                fill="currentColor"
              />
              <path
                d="M64,0 L160,0 L160,46 C128,44 96,30 64,0 Z"
                className="text-reader-terracotta"
                fill="currentColor"
              />
            </svg>

            <div className="relative z-10 flex min-w-0 flex-col gap-xs pt-xs">
              <div className="flex items-center gap-sm">
                <span className="font-title text-headline-lg leading-none text-primary">Azrah</span>
                {isProActive ? (
                  <span className="inline-flex shrink-0 items-center gap-xs rounded-full bg-accent-amber px-sm py-xs font-caption text-caption font-bold text-primary">
                    PRO
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-light-surface-muted px-sm py-xs font-caption text-caption text-light-on-surface">
                    FREE
                  </span>
                )}
              </div>
              <div className="flex items-center gap-xs">
                <span className="shrink-0 font-label text-label-sm text-primary">
                  Learning Space
                </span>
                <span className="truncate font-caption text-caption text-light-on-surface-muted">
                  • {getClassName(profile?.classId)}
                </span>
              </div>
            </div>

            <NotificationBell />
          </header>
        )}

        <main className={clsx('flex flex-1 flex-col', !isDetailPage && 'px-screen-x pt-lg')}>
          <Outlet />
        </main>

        {/* Floating Dark Pill Bottom Navigation Bar (5 Tabs) */}
        <div className="pb-safe pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-screen-x">
          <nav
            aria-label="Navigasi utama murid"
            className="pointer-events-auto flex w-full max-w-sm items-center justify-between rounded-full bg-primary p-sm shadow-lg"
          >
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                aria-label={item.label}
                className={({ isActive }) =>
                  clsx(
                    'transition-all duration-state-change',
                    isActive
                      ? 'inline-flex items-center gap-xs rounded-full bg-light-surface px-md py-sm font-label text-label-sm text-primary'
                      : 'flex h-10 w-10 items-center justify-center rounded-full text-on-primary/70 hover:text-on-primary'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <MaterialIcon
                      name={item.icon}
                      filled={isActive}
                      className={isActive ? 'text-title-md' : 'text-headline-md'}
                    />
                    {isActive && <span>{item.label}</span>}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>
      </div>
    </div>
  );
}
