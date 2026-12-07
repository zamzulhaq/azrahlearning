import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import clsx from 'clsx';
import { CopyrightFooter } from '../../components/common/CopyrightFooter';
import { MaterialIcon } from '../../components/common/MaterialIcon';
import { useAuth } from '../../contexts/AuthContext';
import { logoutCurrentUser } from '../../services/authService';
import { getInitials } from '../../utils/format';

const ADMIN_MAIN_NAV = [
  { to: '/admin', label: 'Ringkasan', icon: 'grid_view', end: true },
  { to: '/admin/users', label: 'Murid & Kelas', icon: 'group', end: false },
  { to: '/admin/sessions', label: 'Sesi & Presensi', icon: 'event_available', end: false },
  { to: '/admin/assignments', label: 'Tugas & Rekap', icon: 'assignment_turned_in', end: false },
  { to: '/admin/materials', label: 'Materi Belajar', icon: 'menu_book', end: false },
];

export function AdminWebLayout() {
  const { profile } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const initials = getInitials(profile?.fullName || 'Admin');

  const navContent = (
    <div className="flex h-full flex-col justify-between gap-xl p-lg">
      <div className="flex flex-col gap-lg">
        {/* Brand */}
        <div className="flex items-center justify-between px-xs">
          <Link to="/admin" className="flex items-center gap-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-reader-terracotta font-display text-label-md text-on-reader-terracotta">
              A
            </span>
            <div className="flex flex-col">
              <span className="font-title text-title-md text-primary">Azrah Store</span>
              <span className="font-caption text-caption text-light-on-surface-muted">
                Admin Master
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-light-surface-muted text-light-on-surface lg:hidden"
            aria-label="Tutup menu"
          >
            <MaterialIcon name="close" className="text-title-md" />
          </button>
        </div>

        <div className="flex flex-col gap-lg border-t border-light-outline pt-lg">
          {/* Primary Admin Navigation */}
          <nav aria-label="Menu Admin" className="flex flex-col gap-xs">
            {ADMIN_MAIN_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-md rounded-full px-md py-sm font-label text-label-md transition-colors duration-state-change',
                    isActive
                      ? 'bg-primary text-on-primary'
                      : 'text-light-on-surface-muted hover:bg-light-surface-muted hover:text-primary'
                  )
                }
              >
                <MaterialIcon name={item.icon} className="text-title-md" />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Separated Modular Pro Membership Manager Item */}
          <div className="border-t border-light-outline pt-md">
            <NavLink
              to="/admin/pro"
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                clsx(
                  'flex items-center gap-md rounded-full px-md py-sm font-label text-label-md transition-colors duration-state-change',
                  isActive
                    ? 'bg-reader-terracotta text-on-reader-terracotta'
                    : 'bg-pastel-lilac/35 text-primary hover:bg-pastel-lilac/55'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <MaterialIcon
                    name="workspace_premium"
                    filled
                    className={clsx(
                      'text-title-md',
                      isActive ? 'text-accent-amber' : 'text-reader-terracotta'
                    )}
                  />
                  <span>Pro Membership</span>
                </>
              )}
            </NavLink>
          </div>
        </div>
      </div>

      {/* Compact Bottom Mentor Card + Copyright */}
      <div className="flex flex-col gap-sm">
        <div className="flex items-center justify-between gap-sm rounded-card bg-light-surface-muted p-md">
          <div className="flex min-w-0 items-center gap-sm">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-reader-terracotta font-display text-label-sm text-on-reader-terracotta">
              {initials}
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-label text-label-sm text-primary">
                {profile?.fullName || 'Admin'}
              </span>
              <span className="truncate font-caption text-caption text-light-on-surface-muted">
                Lead Mentor
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => logoutCurrentUser()}
            aria-label="Keluar Akun"
            title="Keluar Akun"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-light-outline bg-light-surface text-light-on-surface-muted transition-colors duration-state-change hover:text-primary"
          >
            <MaterialIcon name="logout" className="text-label-md" />
          </button>
        </div>

        <CopyrightFooter className="py-xs text-[10px]" />
      </div>
    </div>
  );

  return (
    <div className="grid min-h-screen grid-cols-1 bg-light-surface-muted text-light-on-surface font-body antialiased lg:grid-cols-[264px_1fr]">
      {/* Persistent Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen border-r border-light-outline bg-light-surface lg:block">
        {navContent}
      </aside>

      {/* Mobile Drawer for narrow desktop/tablet web browsers */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-primary/45 backdrop-blur-[1px] lg:hidden"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="h-full w-72 bg-light-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {navContent}
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-light-outline bg-light-surface/95 px-screen-x py-md backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-light-surface-muted text-primary"
            aria-label="Buka menu"
          >
            <MaterialIcon name="menu" className="text-headline-md" />
          </button>
          <span className="font-title text-title-md text-primary">Azrah Admin Master</span>
          <div className="w-10" />
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-xl p-screen-x lg:p-xl">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
