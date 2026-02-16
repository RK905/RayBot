import type { SelectHTMLAttributes } from 'react';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  className?: string;
  children: React.ReactNode;
}

export function Select({ className = '', children, ...props }: SelectProps) {
  const base =
    'w-full rounded-input border border-default bg-elevated px-3 py-2 text-body text-neutral-text transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-base disabled:opacity-50 disabled:cursor-not-allowed';
  return (
    <select className={`${base} ${className}`} {...props}>
      {children}
    </select>
  );
}
