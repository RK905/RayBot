import type { HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}

export function Card({ title, action, children, className = '', ...props }: CardProps) {
  return (
    <div
      className={`flex flex-col rounded-panel border border-default bg-surface shadow-panel overflow-hidden ${className}`}
      {...props}
    >
      {(title ?? action) && (
        <div className="flex items-center justify-between border-b border-default px-3 py-2">
          {title && <h2 className="text-heading text-neutral-text">{title}</h2>}
          {action && <div>{action}</div>}
        </div>
      )}
      <div className="flex-1 flex flex-col min-h-0">{children}</div>
    </div>
  );
}
