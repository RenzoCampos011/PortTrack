import { cn } from '@/lib/utils';

interface BadgeProps {
  variant: 'transit' | 'completed';
  children: React.ReactNode;
  className?: string;
}

export function Badge({ variant, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-wide',
        variant === 'transit' &&
          'bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/30',
        variant === 'completed' &&
          'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30',
        className
      )}
    >
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          variant === 'transit' && 'bg-amber-400 animate-pulse',
          variant === 'completed' && 'bg-emerald-400'
        )}
      />
      {children}
    </span>
  );
}
