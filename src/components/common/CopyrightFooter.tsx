import clsx from 'clsx';

interface CopyrightFooterProps {
  dark?: boolean;
  className?: string;
}

export function CopyrightFooter({ dark = false, className }: CopyrightFooterProps) {
  return (
    <footer
      className={clsx(
        'py-lg text-center font-caption text-caption',
        dark ? 'text-on-reader-terracotta/90' : 'text-light-on-surface-muted',
        className
      )}
    >
      Azrah Learning Space • Developed by{' '}
      <span className={clsx('font-semibold', dark ? 'text-on-reader-terracotta' : 'text-primary')}>
        Azzam Khalifatulhaq
      </span>
    </footer>
  );
}
