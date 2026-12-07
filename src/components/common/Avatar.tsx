import clsx from 'clsx';
import { pickAvatarColor } from '../../constants/classes';
import { getInitials } from '../../utils/format';
import { MaterialIcon } from './MaterialIcon';

interface AvatarProps {
  name: string;
  avatarUrl?: string;
  avatarColor?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isPro?: boolean;
  showCrown?: boolean;
  rankBadge?: 1 | 2 | 3;
  className?: string;
}

const SIZE_STYLES = {
  sm: 'w-9 h-9 text-label-sm',
  md: 'w-12 h-12 text-title-md',
  lg: 'w-14 h-14 text-title-md',
  xl: 'w-20 h-20 text-headline-lg',
};

export function Avatar({
  name,
  avatarUrl,
  avatarColor,
  size = 'md',
  isPro = false,
  showCrown = false,
  rankBadge,
  className,
}: AvatarProps) {
  // Map legacy hex colors to soft pastel tokens cleanly
  const bgColor = avatarColor && avatarColor.startsWith('#') ? avatarColor : pickAvatarColor(name);
  const initials = getInitials(name);

  const innerAvatar = (
    <div
      className={clsx(
        'relative flex shrink-0 items-center justify-center overflow-hidden rounded-full font-headline font-bold text-primary select-none',
        SIZE_STYLES[size],
        isPro && 'border-2 border-light-surface'
      )}
      style={{ backgroundColor: bgColor }}
    >
      {avatarUrl ? (
        <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
      ) : (
        <span>{initials}</span>
      )}
    </div>
  );

  return (
    <div className={clsx('relative inline-flex flex-col items-center', className)}>
      {showCrown && (
        <span
          className="mb-xs text-primary drop-shadow-xs"
          title="Pengumpul Tercepat"
        >
          <MaterialIcon
            name="workspace_premium"
            filled
            className={rankBadge === 1 ? 'text-headline-md' : 'text-title-md'}
          />
        </span>
      )}

      <div className="relative inline-flex">
        {isPro ? (
          <div
            className={clsx(
              'inline-flex rounded-full',
              size === 'sm' ? 'pro-rainbow-ring-sm' : 'pro-rainbow-ring'
            )}
            title="Akun Pro Aktif"
          >
            {innerAvatar}
          </div>
        ) : (
          innerAvatar
        )}

        {rankBadge && (
          <span className="absolute -right-1 -bottom-1 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-primary font-caption text-caption font-bold text-on-primary shadow-xs">
            {rankBadge}
          </span>
        )}
      </div>
    </div>
  );
}
