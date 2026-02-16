import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  children: React.ReactNode;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-primary text-white hover:bg-primary-hover focus-visible:ring-primary/40 disabled:opacity-50 disabled:pointer-events-none',
  secondary:
    'bg-elevated text-neutral-text border border-default hover:bg-slate-600 focus-visible:ring-primary/40 disabled:opacity-50 disabled:pointer-events-none',
  danger:
    'bg-danger text-white hover:bg-danger-hover focus-visible:ring-danger/40 disabled:opacity-50 disabled:pointer-events-none',
  ghost:
    'bg-transparent text-neutral-muted hover:text-neutral-text hover:bg-elevated/50 focus-visible:ring-primary/40 disabled:opacity-50 disabled:pointer-events-none',
};

export function Button({
  variant = 'primary',
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center rounded-input px-3 py-1.5 text-body font-medium transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-base';
  return (
    <button
      type="button"
      className={`${base} ${variantClasses[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <>
          <span className="mr-2 h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
          Loading…
        </>
      ) : (
        children
      )}
    </button>
  );
}
