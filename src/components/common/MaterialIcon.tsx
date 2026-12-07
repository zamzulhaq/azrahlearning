import clsx from 'clsx';

interface MaterialIconProps {
  name: string;
  filled?: boolean;
  className?: string;
}

export function MaterialIcon({ name, filled = false, className }: MaterialIconProps) {
  return (
    <span
      className={clsx(
        'material-symbols-outlined select-none',
        filled && 'material-symbols-filled',
        className
      )}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}
