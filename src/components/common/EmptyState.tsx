import React from 'react';
import clsx from 'clsx';
import { MaterialIcon } from './MaterialIcon';

interface EmptyStateProps {
  icon: React.ReactNode | string;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={clsx(
        'flex flex-col items-center justify-center rounded-card border border-light-outline bg-light-surface-muted/70 px-lg py-xl text-center',
        className
      )}
    >
      <div className="mb-md flex h-12 w-12 items-center justify-center rounded-full bg-light-surface text-reader-terracotta shadow-xs">
        {typeof icon === 'string' ? (
          <MaterialIcon name={icon} className="text-headline-md" />
        ) : (
          icon
        )}
      </div>
      <h3 className="font-title text-title-md text-light-on-surface">{title}</h3>
      <p className="mt-xs max-w-xs font-caption text-caption leading-relaxed text-light-on-surface-muted">
        {description}
      </p>
      {action && <div className="mt-md">{action}</div>}
    </div>
  );
}
