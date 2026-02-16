import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  className?: string;
}

export function Input({ className = '', ...props }: InputProps) {
  const base =
    'w-full rounded-input border border-default bg-elevated px-3 py-2 text-body text-neutral-text placeholder:text-neutral-caption transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-base disabled:opacity-50 disabled:cursor-not-allowed';
  return <input className={`${base} ${className}`} {...props} />;
}
