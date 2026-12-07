import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { useAuth } from '../../contexts/AuthContext';
import {
  markAllNotificationsRead,
  markNotificationRead,
  subscribeStudentNotifications,
} from '../../services/notificationService';
import type { AppNotification, NotificationType } from '../../types';
import { formatRelativeTimeID } from '../../utils/format';
import { MaterialIcon } from './MaterialIcon';

const TYPE_ICON: Record<NotificationType, string> = {
  task: 'assignment',
  schedule: 'notifications_active',
  pro: 'workspace_premium',
  system: 'info',
};

interface NotificationBellProps {
  compact?: boolean;
}

export function NotificationBell({ compact = false }: NotificationBellProps) {
  const { profile } = useAuth();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);

  useEffect(() => {
    if (!profile || profile.role !== 'student') return;
    return subscribeStudentNotifications(profile.uid, profile.classId, setItems);
  }, [profile]);

  const unreadCount = useMemo(() => {
    if (!profile) return 0;
    return items.filter((n) => !(n.isReadBy || []).includes(profile.uid)).length;
  }, [items, profile]);

  const handleOpenItem = async (item: AppNotification) => {
    if (!profile) return;
    if (!(item.isReadBy || []).includes(profile.uid)) {
      await markNotificationRead(item.id, profile.uid).catch(() => {});
    }
  };

  const handleMarkAll = async () => {
    if (!profile) return;
    await markAllNotificationsRead(items, profile.uid).catch(() => {});
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={clsx(
          'relative z-10 flex items-center justify-center rounded-full transition-colors duration-state-change',
          compact
            ? 'h-10 w-10 bg-light-surface-muted text-light-on-surface hover:bg-light-outline'
            : 'mt-xs mr-xs h-11 w-11 bg-light-surface text-primary shadow-sm hover:bg-light-surface-muted'
        )}
        aria-label="Buka notifikasi belajar"
      >
        <MaterialIcon
          name="notifications"
          className={compact ? 'text-title-md' : 'text-headline-md'}
        />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-amber px-1 font-caption text-caption font-bold text-primary tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-primary/40 backdrop-blur-[1px] sm:items-center sm:p-lg"
          onClick={() => setOpen(false)}
        >
          <div
            className="pb-safe flex max-h-[84vh] w-full max-w-md flex-col rounded-t-sheet bg-light-surface px-screen-x pt-lg pb-xl text-light-on-surface shadow-2xl sm:rounded-screen"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-md h-1 w-10 rounded-full bg-light-outline" />

            <div className="mb-md flex items-center justify-between gap-sm">
              <div className="flex items-center gap-sm">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Notifikasi Belajar
                </h2>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-accent-amber/30 px-sm py-xs font-caption text-caption font-bold text-primary tabular-nums">
                    {unreadCount} Baru
                  </span>
                )}
              </div>

              <div className="flex items-center gap-xs">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAll}
                    className="rounded-full bg-light-surface-muted px-md py-xs font-label text-label-sm text-primary hover:bg-light-outline"
                  >
                    Tandai Semua
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup notifikasi"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-light-surface-muted text-light-on-surface"
                >
                  <MaterialIcon name="close" className="text-title-md" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-sm overflow-y-auto">
              {items.length === 0 ? (
                <div className="py-xl text-center">
                  <MaterialIcon
                    name="notifications_none"
                    className="text-display-lg-mobile text-light-outline"
                  />
                  <p className="mt-sm font-label text-label-md text-light-on-surface">
                    Belum ada notifikasi
                  </p>
                  <p className="mt-xs font-caption text-caption text-light-on-surface-muted">
                    Pengingat kelas, tugas baru, dan info Pro akan tampil di sini.
                  </p>
                </div>
              ) : (
                items.map((item) => {
                  const isRead = profile ? (item.isReadBy || []).includes(profile.uid) : true;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleOpenItem(item)}
                      className={clsx(
                        'flex w-full items-start gap-sm rounded-card border border-light-outline p-md text-left transition-colors duration-state-change',
                        isRead
                          ? 'bg-light-surface hover:bg-light-surface-muted/60'
                          : 'bg-light-surface-muted'
                      )}
                    >
                      <MaterialIcon
                        name={TYPE_ICON[item.type] || 'info'}
                        className="mt-0.5 shrink-0 text-title-md text-primary"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-sm">
                          <span className="font-label text-label-md text-light-on-surface">
                            {item.title}
                          </span>
                          {!isRead && (
                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-reader-terracotta" />
                          )}
                        </div>
                        <p className="mt-xs font-caption text-caption leading-relaxed text-light-on-surface-muted">
                          {item.message}
                        </p>
                        <p className="mt-xs font-caption text-caption text-light-text-secondary">
                          {formatRelativeTimeID(item.createdAt)}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
