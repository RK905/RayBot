interface EmptyStateProps {
  title: string;
  description?: string;
  className?: string;
}

export function EmptyState({ title, description, className = '' }: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center flex-1 p-6 text-center ${className}`}
    >
      <p className="text-body text-neutral-muted font-medium">{title}</p>
      {description && <p className="text-caption text-neutral-caption mt-1 max-w-xs">{description}</p>}
    </div>
  );
}
