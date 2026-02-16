type BadgeVariant = 'success' | 'danger' | 'warning' | 'neutral';

interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  success: 'bg-success/20 text-success border-success/40',
  danger: 'bg-danger/20 text-red-300 border-danger/40',
  warning: 'bg-warning/20 text-amber-300 border-warning/40',
  neutral: 'bg-elevated text-neutral-muted border-default',
};

export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  const base = 'inline-flex items-center rounded-full border px-2 py-0.5 text-caption font-medium';
  return <span className={`${base} ${variantClasses[variant]} ${className}`}>{children}</span>;
}
